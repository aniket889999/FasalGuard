import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
from fasal_guard.config import settings

async def check():
    print("DATABASE_URL:", settings.DATABASE_URL)
    engine = create_async_engine(settings.DATABASE_URL)
    async with engine.begin() as conn:
        result = await conn.execute(text("SELECT COUNT(*) FROM users"))
        count = result.scalar()
        print("Users count:", count)
        
        result = await conn.execute(text("SELECT email, hashed_password FROM users WHERE email = 'admin@fasalguard.com'"))
        user = result.fetchone()
        print("admin@fasalguard.com user:", user)
        
        if user:
            from fasal_guard.auth import verify_password
            matches = verify_password('FasalGuard123!', user[1])
            print("Password verification:", matches)

if __name__ == "__main__":
    asyncio.run(check())
