import json
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from fasal_guard.models import AuditLog, User

async def create_audit_log(
    db: AsyncSession,
    user: User,
    action: str,
    entity_type: str,
    entity_id: str,
    before: dict = None,
    after: dict = None,
    ip_address: str = None
):
    log = AuditLog(
        organization_id=user.organization_id,
        user_id=user.id,
        entity_type=entity_type,
        entity_id=str(entity_id),
        action=action,
        before_json=json.dumps(before) if before else None,
        after_json=json.dumps(after) if after else None,
        ip_address=ip_address
    )
    db.add(log)
    await db.commit()
    return log
