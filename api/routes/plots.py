import uuid
import datetime
from pydantic import BaseModel, ConfigDict, BeforeValidator
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import shapely.geometry
from shapely import wkt as shapely_wkt
from geoalchemy2.shape import to_shape
from fasal_guard.database import get_db
from fasal_guard.models import Plot
from api.routes.auth_router import require_role, get_current_user
from api.audit_logger import create_audit_log

router = APIRouter()

# Convert UUID objects to strings during serialization
UUIDStr = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, uuid.UUID) else v)]

class PlotCreate(BaseModel):
    farmer_name: str
    district: str
    crop_type: str
    area_ha: float
    boundary: dict

class PlotOut(BaseModel):
    id: UUIDStr
    farmer_name: str
    district: str
    crop_type: str
    area_ha: float
    created_at: datetime.datetime
    boundary: dict
    
    model_config = ConfigDict(from_attributes=True)


def convert_boundary_to_geojson(db_boundary) -> dict:
    """
    Utility converting database boundary geometries to GeoJSON mapping representation.
    """
    boundary_str = str(db_boundary)
    if boundary_str.startswith('0103') or not boundary_str.startswith('POLYGON'):
        try:
            geom = to_shape(db_boundary)
        except Exception:
            geom = shapely_wkt.loads(boundary_str)
    else:
        geom = shapely_wkt.loads(boundary_str)
        
    return shapely.geometry.mapping(geom)


@router.post("", response_model=PlotOut, status_code=status.HTTP_201_CREATED)
async def create_plot(
    plot_in: PlotCreate, 
    db: AsyncSession = Depends(get_db),
    current_user = Depends(require_role(["SUPER_ADMIN", "INSURANCE_ANALYST"]))
):
    boundary_dict = plot_in.boundary
    if boundary_dict.get("type") == "Feature":
        boundary_dict = boundary_dict.get("geometry", {})
        
    try:
        geom_shape = shapely.geometry.shape(boundary_dict)
        wkt_str = geom_shape.wkt
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Malformed GeoJSON polygon: {e}"
        )
        
    db_plot = Plot(
        organization_id=current_user.organization_id if current_user.role != "SUPER_ADMIN" else None,
        farmer_name=plot_in.farmer_name,
        district=plot_in.district,
        crop_type=plot_in.crop_type,
        area_ha=plot_in.area_ha,
        boundary=wkt_str
    )
    
    db.add(db_plot)
    await db.commit()
    await db.refresh(db_plot)
    
    boundary_geojson = convert_boundary_to_geojson(db_plot.boundary)
    
    plot_out = PlotOut(
        id=str(db_plot.id),
        farmer_name=db_plot.farmer_name,
        district=db_plot.district,
        crop_type=db_plot.crop_type,
        area_ha=db_plot.area_ha,
        created_at=db_plot.created_at,
        boundary=boundary_geojson
    )
    
    await create_audit_log(
        db=db,
        user=current_user,
        action="CREATE",
        entity_type="Plot",
        entity_id=str(db_plot.id),
        before=None,
        after=plot_out.model_dump(mode="json")
    )
    
    return plot_out


@router.get("", response_model=list[PlotOut])
async def list_plots(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db), current_user = Depends(get_current_user)):
    stmt = select(Plot)
    if current_user.role != "SUPER_ADMIN":
        stmt = stmt.filter(Plot.organization_id == current_user.organization_id)
    
    stmt = stmt.offset(skip).limit(limit)
    result = await db.execute(stmt)
    plots = result.scalars().all()
    
    out_list = []
    for plot in plots:
        geom = shapely_wkt.loads(str(plot.boundary))
        geojson = shapely.geometry.mapping(geom)
        out_list.append(PlotOut(
            id=str(plot.id),
            farmer_name=plot.farmer_name,
            district=plot.district,
            crop_type=plot.crop_type,
            area_ha=plot.area_ha,
            created_at=plot.created_at,
            boundary=geojson
        ))
    return out_list


@router.get("/{plot_id}", response_model=PlotOut)
async def get_plot(plot_id: str, db: AsyncSession = Depends(get_db), current_user = Depends(get_current_user)):
    try:
        plot_uuid = uuid.UUID(plot_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid UUID query parameter format"
        )
        
    stmt = select(Plot).filter(Plot.id == plot_uuid)
    if current_user.role != "SUPER_ADMIN":
        stmt = stmt.filter(Plot.organization_id == current_user.organization_id)
        
    result = await db.execute(stmt)
    plot = result.scalar_one_or_none()
    if not plot:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Plot with ID {plot_id} not found"
        )
        
    boundary_geojson = convert_boundary_to_geojson(plot.boundary)
    return PlotOut(
        id=str(plot.id),
        farmer_name=plot.farmer_name,
        district=plot.district,
        crop_type=plot.crop_type,
        area_ha=plot.area_ha,
        created_at=plot.created_at,
        boundary=boundary_geojson
    )
