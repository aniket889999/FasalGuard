import uuid
import datetime
from pydantic import BaseModel, ConfigDict, BeforeValidator
from typing import Annotated, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from fasal_guard.database import get_db
from fasal_guard.models import Plot, IrrigationAdvisory, FarmerContact
from api.routes.plots import convert_boundary_to_geojson
from pipeline.advisory_engine import run_irrigation_advisory
from pipeline.sms_bot import AlertBot
from api.routes.auth_router import require_role, get_current_user
from api.audit_logger import create_audit_log
from fasal_guard.models import ActivityLog

router = APIRouter()

# Schema string coersions
UUIDStr = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, uuid.UUID) else v)]

class IrrigationRequest(BaseModel):
    observation_date: Optional[str] = None   # YYYY-MM-DD, defaults to today
    crop_type: Optional[str] = None          # if None, auto-detect from satellite

class FarmerContactCreate(BaseModel):
    phone_number: str
    preferred_language: str = "hindi"
    whatsapp_enabled: bool = True
    sms_enabled: bool = True

class FarmerContactOut(BaseModel):
    id: UUIDStr
    plot_id: UUIDStr
    phone_number: str
    preferred_language: str
    whatsapp_enabled: bool
    sms_enabled: bool
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

class AdvisoryOut(BaseModel):
    id: UUIDStr
    plot_id: UUIDStr
    created_at: datetime.datetime
    soil_moisture_pct: float
    water_deficit_mm: float
    crop_type_detected: str
    phenological_stage: str
    alert_level: str
    advisory_text: str
    advisory_hindi: str
    ndvi: float
    ndwi: float
    sms_sent: bool

    model_config = ConfigDict(from_attributes=True)


@router.post("/{plot_id}/advisory", response_model=AdvisoryOut, status_code=status.HTTP_201_CREATED)
async def create_advisory(
    plot_id: str, 
    request: IrrigationRequest, 
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_role(["SUPER_ADMIN", "INSURANCE_ANALYST", "DISTRICT_OFFICER"]))
):
    try:
        plot_uuid = uuid.UUID(plot_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid plot UUID format"
        )
        
    plot_stmt = select(Plot).filter(Plot.id == plot_uuid)
    if current_user.role != "SUPER_ADMIN":
        plot_stmt = plot_stmt.filter(Plot.organization_id == current_user.organization_id)
        
    plot_res = await db.execute(plot_stmt)
    plot = plot_res.scalar_one_or_none()
    if not plot:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Plot with ID {plot_id} not found or access denied"
        )
        
    boundary_geojson = convert_boundary_to_geojson(plot.boundary)
    
    # Run advisory pipeline
    try:
        advisory_data = run_irrigation_advisory(
            geojson_polygon=boundary_geojson,
            crop_type=request.crop_type,
            area_ha=plot.area_ha,
            observation_date=request.observation_date
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Soil moisture advisory pipeline failure: {e}"
        )
        
    db_advisory = IrrigationAdvisory(
        plot_id=plot.id,
        organization_id=current_user.organization_id if current_user.role != "SUPER_ADMIN" else None,
        **advisory_data
    )
    
    # Query FarmerContact if exists
    contact_stmt = select(FarmerContact).filter(FarmerContact.plot_id == plot.id)
    contact_res = await db.execute(contact_stmt)
    contact = contact_res.scalar_one_or_none()
    
    if contact and db_advisory.alert_level != "none":
        try:
            bot = AlertBot()
            message_text = db_advisory.advisory_hindi if contact.preferred_language.lower() == "hindi" else db_advisory.advisory_text
            bot.send_advisory(contact.phone_number, message_text, whatsapp=contact.whatsapp_enabled)
            db_advisory.sms_sent = True
            db_advisory.sms_sent_at = datetime.datetime.utcnow()
        except Exception as e:
            # Advisory generated but SMS delivery logged warning
            db_advisory.sms_sent = False
            
    db.add(db_advisory)
    await db.commit()
    await db.refresh(db_advisory)
    
    # Track activity if high alert
    if db_advisory.alert_level in ["high", "critical"]:
        activity = ActivityLog(
            organization_id=current_user.organization_id if current_user.role != "SUPER_ADMIN" else None,
            user_id=current_user.id,
            activity_type="HIGH_RISK_ALERT",
            message=f"High-risk irrigation alert generated for Plot {plot.farmer_name} in {plot.district}",
            severity="warning"
        )
        db.add(activity)
        await db.commit()
    
    await create_audit_log(
        db=db,
        user=current_user,
        action="CREATE",
        entity_type="IrrigationAdvisory",
        entity_id=str(db_advisory.id),
        before=None,
        after=None  # Can be detailed if needed
    )
    
    return db_advisory


@router.get("/{plot_id}/advisories", response_model=list[AdvisoryOut])
async def list_advisories_for_plot(plot_id: str, db: AsyncSession = Depends(get_db), current_user = Depends(get_current_user)):
    try:
        plot_uuid = uuid.UUID(plot_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid plot UUID format"
        )
        
    stmt = select(IrrigationAdvisory).join(IrrigationAdvisory.plot).filter(IrrigationAdvisory.plot_id == plot_uuid).order_by(IrrigationAdvisory.created_at.desc())
    if current_user.role != "SUPER_ADMIN":
        stmt = stmt.filter(Plot.organization_id == current_user.organization_id)
        
    res = await db.execute(stmt)
    return res.scalars().all()


@router.get("/advisories/alerts", response_model=list[AdvisoryOut])
async def list_critical_alerts(db: AsyncSession = Depends(get_db), current_user = Depends(get_current_user)):
    stmt = select(IrrigationAdvisory).join(IrrigationAdvisory.plot).filter(IrrigationAdvisory.alert_level.in_(["high", "critical"])).order_by(IrrigationAdvisory.created_at.desc())
    if current_user.role != "SUPER_ADMIN":
        stmt = stmt.filter(Plot.organization_id == current_user.organization_id)
        
    res = await db.execute(stmt)
    return res.scalars().all()


@router.post("/{plot_id}/contact", response_model=FarmerContactOut, status_code=status.HTTP_201_CREATED)
async def update_contact(
    plot_id: str, 
    contact_in: FarmerContactCreate, 
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_role(["SUPER_ADMIN", "INSURANCE_ANALYST", "DISTRICT_OFFICER"]))
):
    try:
        plot_uuid = uuid.UUID(plot_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid plot UUID format"
        )
        
    plot_stmt = select(Plot).filter(Plot.id == plot_uuid)
    if current_user.role != "SUPER_ADMIN":
        plot_stmt = plot_stmt.filter(Plot.organization_id == current_user.organization_id)
        
    plot_res = await db.execute(plot_stmt)
    plot = plot_res.scalar_one_or_none()
    if not plot:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Plot with ID {plot_id} not found or access denied"
        )
        
    stmt = select(FarmerContact).filter(FarmerContact.plot_id == plot_uuid)
    res = await db.execute(stmt)
    contact = res.scalar_one_or_none()
    
    if contact:
        contact.phone_number = contact_in.phone_number
        contact.preferred_language = contact_in.preferred_language
        contact.whatsapp_enabled = contact_in.whatsapp_enabled
        contact.sms_enabled = contact_in.sms_enabled
        action = "UPDATE"
    else:
        contact = FarmerContact(
            plot_id=plot_uuid,
            organization_id=current_user.organization_id if current_user.role != "SUPER_ADMIN" else None,
            phone_number=contact_in.phone_number,
            preferred_language=contact_in.preferred_language,
            whatsapp_enabled=contact_in.whatsapp_enabled,
            sms_enabled=contact_in.sms_enabled
        )
        db.add(contact)
        action = "CREATE"
        
    await db.commit()
    await db.refresh(contact)
    
    await create_audit_log(
        db=db,
        user=current_user,
        action=action,
        entity_type="FarmerContact",
        entity_id=str(contact.id),
        before=None,
        after={"phone_number": contact.phone_number}
    )
    
    return contact


@router.get("/{plot_id}/contact", response_model=FarmerContactOut)
async def get_contact(plot_id: str, db: AsyncSession = Depends(get_db), current_user = Depends(get_current_user)):
    try:
        plot_uuid = uuid.UUID(plot_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid plot UUID format"
        )
        
    stmt = select(FarmerContact).join(FarmerContact.plot).filter(FarmerContact.plot_id == plot_uuid)
    if current_user.role != "SUPER_ADMIN":
        stmt = stmt.filter(Plot.organization_id == current_user.organization_id)
        
    res = await db.execute(stmt)
    contact = res.scalar_one_or_none()
    if not contact:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Farmer contact not found for plot {plot_id} or access denied"
        )
    return contact
