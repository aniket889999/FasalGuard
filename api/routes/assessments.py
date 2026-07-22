import uuid
import datetime
from pydantic import BaseModel, ConfigDict, BeforeValidator
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from datetime import datetime as dt_parser
from fasal_guard.database import get_db
from fasal_guard.models import Plot, Assessment, Payout
from pipeline.payout_engine import run_full_pipeline
from api.routes.plots import convert_boundary_to_geojson
from pipeline.confidence_score import calculate_confidence
from api.routes.auth_router import require_role, get_current_user
from api.audit_logger import create_audit_log
from fasal_guard.models import ActivityLog

router = APIRouter()

# Validators converting database types (UUID, Date) to strings for JSON representation
UUIDStr = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, uuid.UUID) else v)]
DateStr = Annotated[str, BeforeValidator(lambda v: v.strftime("%Y-%m-%d") if isinstance(v, datetime.date) else v)]

class AssessmentRequest(BaseModel):
    season_start: str
    damage_date: str
    season_end: str

class PayoutOut(BaseModel):
    id: UUIDStr
    amount_inr: float
    status: str
    created_at: datetime.datetime
    
    model_config = ConfigDict(from_attributes=True)

class AssessmentOut(BaseModel):
    id: UUIDStr
    plot_id: UUIDStr
    assessed_at: datetime.datetime
    ndvi_before: float
    ndvi_after: float
    ndvi_delta: float
    loss_pct: float
    triggered: bool
    satellite_date_before: DateStr
    satellite_date_after: DateStr
    payout: PayoutOut | None = None
    
    confidence_score: int | None = None
    confidence_level: str | None = None
    confidence_factors: list[str] | None = None
    confidence_sources: dict[str, str] | None = None
    
    model_config = ConfigDict(from_attributes=True)


async def populate_confidence(assessment: Assessment, db: AsyncSession) -> dict:
    """Helper to fetch latest advisory metrics and populate confidence values on output."""
    from fasal_guard.models import IrrigationAdvisory
    advisory_stmt = select(IrrigationAdvisory).filter(IrrigationAdvisory.plot_id == assessment.plot_id).order_by(IrrigationAdvisory.created_at.desc()).limit(1)
    res = await db.execute(advisory_stmt)
    latest_advisory = res.scalar_one_or_none()
    
    ndwi = latest_advisory.ndwi if latest_advisory else -0.15
    soil_moisture = latest_advisory.soil_moisture_pct if latest_advisory else 42.5
    
    confidence = calculate_confidence(
        loss_pct=assessment.loss_pct,
        ndwi=ndwi,
        soil_moisture_pct=soil_moisture,
        date_start=assessment.satellite_date_before,
        date_end=assessment.satellite_date_after
    )
    
    payout_data = None
    if assessment.payout:
        payout_data = {
            "id": str(assessment.payout.id),
            "amount_inr": assessment.payout.amount_inr,
            "status": assessment.payout.status,
            "created_at": assessment.payout.created_at
        }
        
    sources = {
        "ndvi": "satellite_evidence_real",
        "ndwi": "latest_advisory_telemetry" if latest_advisory else "fallback_mock",
        "soil_moisture": "latest_advisory_telemetry" if latest_advisory else "fallback_mock",
        "timeframe": "satellite_evidence_real"
    }
        
    return {
        "id": str(assessment.id),
        "plot_id": str(assessment.plot_id),
        "assessed_at": assessment.assessed_at,
        "ndvi_before": assessment.ndvi_before,
        "ndvi_after": assessment.ndvi_after,
        "ndvi_delta": assessment.ndvi_delta,
        "loss_pct": assessment.loss_pct,
        "triggered": assessment.triggered,
        "satellite_date_before": assessment.satellite_date_before,
        "satellite_date_after": assessment.satellite_date_after,
        "payout": payout_data,
        "confidence_score": confidence["score"],
        "confidence_level": confidence["level"],
        "confidence_factors": confidence["factors"],
        "confidence_sources": sources
    }


@router.post("/{plot_id}", response_model=AssessmentOut, status_code=status.HTTP_201_CREATED)
async def create_assessment(
    plot_id: str, 
    request: AssessmentRequest, 
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_role(["SUPER_ADMIN", "INSURANCE_ANALYST"]))
):
    try:
        plot_uuid = uuid.UUID(plot_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid plot UUID format"
        )
        
    stmt = select(Plot).filter(Plot.id == plot_uuid)
    if current_user.role != "SUPER_ADMIN":
        stmt = stmt.filter(Plot.organization_id == current_user.organization_id)
        
    result = await db.execute(stmt)
    plot = result.scalar_one_or_none()
    if not plot:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Plot with ID {plot_id} not found or access denied"
        )
        
    # Convert boundary shape to GeoJSON format
    boundary_geojson = convert_boundary_to_geojson(plot.boundary)
    
    # Run parametric insurance evaluation engine
    try:
        pipeline_res = run_full_pipeline(
            geojson_polygon=boundary_geojson,
            area_ha=plot.area_ha,
            season_start=request.season_start,
            damage_date=request.damage_date,
            season_end=request.season_end
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Telemetry assessment pipeline failure: {e}"
        )
        
    # Parse dates from the pipeline results
    try:
        sat_date_before = dt_parser.strptime(pipeline_res["date_before"], "%Y-%m-%d").date()
        sat_date_after = dt_parser.strptime(pipeline_res["date_after"], "%Y-%m-%d").date()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed parsing dates from telemetry pipeline: {e}"
        )
        
    # Create assessment database entry
    db_assessment = Assessment(
        plot_id=plot.id,
        ndvi_before=pipeline_res["ndvi_before"],
        ndvi_after=pipeline_res["ndvi_after"],
        ndvi_delta=pipeline_res["ndvi_delta"],
        loss_pct=pipeline_res["loss_pct"],
        triggered=pipeline_res["triggered"],
        satellite_date_before=sat_date_before,
        satellite_date_after=sat_date_after
    )
    
    db.add(db_assessment)
    await db.flush()
    
    if db_assessment.triggered:
        payout_amount = pipeline_res["amount_inr"]
        db_payout = Payout(
            assessment_id=db_assessment.id,
            amount_inr=payout_amount,
            status="pending"
        )
        db.add(db_payout)
        
    await db.commit()
    
    # Eager load payouts using selectinload
    stmt = select(Assessment).options(selectinload(Assessment.payout)).filter(Assessment.id == db_assessment.id)
    res = await db.execute(stmt)
    db_assessment = res.scalar_one()
    
    assessment_data = await populate_confidence(db_assessment, db)
    
    await create_audit_log(
        db=db,
        user=current_user,
        action="CREATE",
        entity_type="Assessment",
        entity_id=str(db_assessment.id),
        before=None,
        after=assessment_data
    )
    
    if db_assessment.triggered:
        activity = ActivityLog(
            organization_id=current_user.organization_id if current_user.role != "SUPER_ADMIN" else None,
            user_id=current_user.id,
            activity_type="PAYOUT_RECOMMENDED",
            message=f"Payout recommended for Plot {plot.farmer_name} in {plot.district}",
            severity="success",
            metadata_json=f'{{"amount_inr": {pipeline_res["amount_inr"]}}}'
        )
        db.add(activity)
        await db.commit()
    
    return assessment_data


@router.get("", response_model=list[AssessmentOut])
async def list_assessments(db: AsyncSession = Depends(get_db), current_user = Depends(get_current_user)):
    stmt = select(Assessment).join(Assessment.plot).options(selectinload(Assessment.payout)).order_by(Assessment.assessed_at.desc())
    if current_user.role != "SUPER_ADMIN":
        stmt = stmt.filter(Plot.organization_id == current_user.organization_id)
        
    result = await db.execute(stmt)
    assessments = result.scalars().all()
    return [await populate_confidence(a, db) for a in assessments]


@router.get("/{assessment_id}", response_model=AssessmentOut)
async def get_assessment(assessment_id: str, db: AsyncSession = Depends(get_db), current_user = Depends(get_current_user)):
    try:
        assess_uuid = uuid.UUID(assessment_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid assessment UUID format"
        )
        
    stmt = select(Assessment).join(Assessment.plot).options(selectinload(Assessment.payout)).filter(Assessment.id == assess_uuid)
    if current_user.role != "SUPER_ADMIN":
        stmt = stmt.filter(Plot.organization_id == current_user.organization_id)
        
    result = await db.execute(stmt)
    assessment = result.scalar_one_or_none()
    if not assessment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Assessment with ID {assessment_id} not found"
        )
        
    return await populate_confidence(assessment, db)


class BatchAssessmentRequest(BaseModel):
    district: str

class BatchAssessmentResponse(BaseModel):
    plots_processed: int
    payouts_recommended: int
    total_recommended_amount: float
    failed: int

@router.post("/batch", response_model=BatchAssessmentResponse)
async def create_batch_assessment(
    request: BatchAssessmentRequest,
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_role(["SUPER_ADMIN", "INSURANCE_ANALYST", "DISTRICT_OFFICER"]))
):
    stmt = select(Plot).filter(Plot.district == request.district)
    if current_user.role != "SUPER_ADMIN":
        stmt = stmt.filter(Plot.organization_id == current_user.organization_id)
        
    result = await db.execute(stmt)
    plots = result.scalars().all()
    
    plots_processed = 0
    payouts_recommended = 0
    total_amount = 0.0
    failed = 0
    
    # Defaults for batch testing to avoid requiring payload dates
    season_start = "2023-06-01"
    damage_date = "2023-08-15"
    season_end = "2023-10-31"
    
    for plot in plots:
        try:
            boundary_geojson = convert_boundary_to_geojson(plot.boundary)
            pipeline_res = run_full_pipeline(
                geojson_polygon=boundary_geojson,
                area_ha=plot.area_ha,
                season_start=season_start,
                damage_date=damage_date,
                season_end=season_end
            )
            
            sat_date_before = dt_parser.strptime(pipeline_res["date_before"], "%Y-%m-%d").date()
            sat_date_after = dt_parser.strptime(pipeline_res["date_after"], "%Y-%m-%d").date()
            
            db_assessment = Assessment(
                plot_id=plot.id,
                organization_id=current_user.organization_id if current_user.role != "SUPER_ADMIN" else None,
                ndvi_before=pipeline_res["ndvi_before"],
                ndvi_after=pipeline_res["ndvi_after"],
                ndvi_delta=pipeline_res["ndvi_delta"],
                loss_pct=pipeline_res["loss_pct"],
                triggered=pipeline_res["triggered"],
                satellite_date_before=sat_date_before,
                satellite_date_after=sat_date_after
            )
            db.add(db_assessment)
            await db.flush()
            
            plots_processed += 1
            
            if db_assessment.triggered:
                payout_amount = pipeline_res["amount_inr"]
                db_payout = Payout(
                    organization_id=current_user.organization_id if current_user.role != "SUPER_ADMIN" else None,
                    assessment_id=db_assessment.id,
                    amount_inr=payout_amount,
                    status="pending"
                )
                db.add(db_payout)
                payouts_recommended += 1
                total_amount += payout_amount
                
                activity = ActivityLog(
                    organization_id=current_user.organization_id if current_user.role != "SUPER_ADMIN" else None,
                    user_id=current_user.id,
                    activity_type="PAYOUT_RECOMMENDED",
                    message=f"Batch generated payout for Plot {plot.farmer_name} in {plot.district}",
                    severity="success",
                    metadata_json=f'{{"amount_inr": {payout_amount}}}'
                )
                db.add(activity)
                
        except Exception as e:
            failed += 1
            
    await db.commit()
    
    # Audit log
    await create_audit_log(
        db=db,
        user=current_user,
        action="CREATE",
        entity_type="BatchAssessment",
        entity_id=request.district,
        before=None,
        after={
            "plots_processed": plots_processed,
            "payouts_recommended": payouts_recommended,
            "total_amount": total_amount,
            "failed": failed
        }
    )
    
    return BatchAssessmentResponse(
        plots_processed=plots_processed,
        payouts_recommended=payouts_recommended,
        total_recommended_amount=total_amount,
        failed=failed
    )
