from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from fasal_guard.database import get_db
from fasal_guard.models import ActivityLog, User
from api.routes.auth_router import get_current_user

router = APIRouter()

@router.get("/", response_model=List[dict])
async def get_activities(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    stmt = select(ActivityLog)
    if current_user.role != "SUPER_ADMIN":
        stmt = stmt.filter(ActivityLog.organization_id == current_user.organization_id)
    
    stmt = stmt.order_by(ActivityLog.created_at.desc()).limit(50)
    result = await db.execute(stmt)
    logs = result.scalars().all()
    
    return [
        {
            "id": str(log.id),
            "organization_id": str(log.organization_id) if log.organization_id else None,
            "user_id": str(log.user_id) if log.user_id else None,
            "activity_type": log.activity_type,
            "message": log.message,
            "severity": log.severity,
            "metadata_json": log.metadata_json,
            "created_at": log.created_at.isoformat() if log.created_at else None
        }
        for log in logs
    ]
