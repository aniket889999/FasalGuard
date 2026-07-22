from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.ext.compiler import compiles
from geoalchemy2.types import Geometry
from fasal_guard.config import settings
import logging

logger = logging.getLogger("fasalguard.database")

# Compile Geometry columns to TEXT on SQLite so we can run/test without spatialite
@compiles(Geometry, 'sqlite')
def compile_geometry_sqlite(element, compiler, **kw):
    return "TEXT"

engine = create_async_engine(
    settings.DATABASE_URL,
    echo=False,
    future=True
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False
)

async def get_async_session():
    """
    FastAPI Depends-compatible generator yielding asynchronous database sessions.
    """
    async with AsyncSessionLocal() as session:
        yield session

# Alias for backward compatibility with existing routers
get_db = get_async_session

async def create_all_tables():
    """
    Coroutine using the async engine to create all tables.
    Also ensures the PostGIS extension is created on PostgreSQL.
    """
    from fasal_guard.models import Base
    async with engine.begin() as conn:
        if engine.dialect.name == "postgresql":
            try:
                from sqlalchemy import text
                await conn.execute(text("CREATE EXTENSION IF NOT EXISTS postgis;"))
                logger.info("Checked/Enabled PostGIS extension on PostgreSQL.")
            except Exception as e:
                logger.warning(f"Could not enable PostGIS extension: {e}")
                
        await conn.run_sync(Base.metadata.create_all)
        logger.info("Synchronized database schemas successfully.")
        
    async with AsyncSessionLocal() as session:
        try:
            from sqlalchemy import select, update
            from fasal_guard.models import User, Organization, Plot, Assessment, Payout, IrrigationAdvisory, FarmerContact
            from fasal_guard.auth import hash_password
            
            # 1. Ensure Default Organization Exists
            stmt_org = select(Organization).filter(Organization.slug == "fasalguard-demo")
            res_org = await session.execute(stmt_org)
            default_org = res_org.scalar_one_or_none()
            
            if not default_org:
                default_org = Organization(
                    name="FasalGuard Demo",
                    slug="fasalguard-demo",
                    type="demo"
                )
                session.add(default_org)
                await session.commit()
                await session.refresh(default_org)
                logger.info("Default Organization created.")
                
            # 2. Data Migration: Assign default organization to existing rows with NULL organization_id
            models_to_update = [User, Plot, Assessment, Payout, IrrigationAdvisory, FarmerContact]
            for model in models_to_update:
                stmt_update = update(model).where(model.organization_id == None).values(organization_id=default_org.id)
                await session.execute(stmt_update)
            await session.commit()
            
            # 3. Seed Demo Users
            demo_accounts = [
                {"full_name": "Super Admin", "email": "admin@fasalguard.com", "role": "SUPER_ADMIN"},
                {"full_name": "Insurance Analyst", "email": "analyst@fasalguard.com", "role": "INSURANCE_ANALYST"},
                {"full_name": "District Officer", "email": "officer@fasalguard.com", "role": "DISTRICT_OFFICER"},
                {"full_name": "Auditor User", "email": "auditor@fasalguard.com", "role": "AUDITOR"}
            ]
            
            created_count = 0
            existed_count = 0
            
            for account in demo_accounts:
                stmt = select(User).filter(User.email == account["email"])
                res = await session.execute(stmt)
                exists = res.scalar_one_or_none()
                
                if not exists:
                    new_user = User(
                        full_name=account["full_name"],
                        email=account["email"],
                        hashed_password=hash_password("FasalGuard123!"),
                        role=account["role"],
                        is_verified=True,
                        organization_id=default_org.id
                    )
                    session.add(new_user)
                    created_count += 1
                else:
                    existed_count += 1
                    
            if created_count > 0:
                await session.commit()
                
            logger.info(f"Demo users seed complete. Created: {created_count}, Already Existed: {existed_count}")
        except Exception as e:
            logger.error(f"Error seeding default users: {e}")
