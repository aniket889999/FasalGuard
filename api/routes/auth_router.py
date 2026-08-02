import uuid
import datetime
from typing import Annotated
from pydantic import BaseModel, ConfigDict, EmailStr, BeforeValidator
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from fasal_guard.database import get_db
from fasal_guard.models import User
from fasal_guard.auth import hash_password, verify_password, create_access_token, create_refresh_token, decode_jwt

router = APIRouter()

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

UUIDStr = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, uuid.UUID) else v)]

class UserRegister(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    role: str = "INSURANCE_ANALYST"

class UserLogin(BaseModel):
    username: EmailStr
    password: str

class TokenRefresh(BaseModel):
    refresh_token: str

class ChangePassword(BaseModel):
    old_password: str
    new_password: str

class UpdateUserRole(BaseModel):
    role: str

class UpdateUserStatus(BaseModel):
    is_active: bool

class ResetUserPassword(BaseModel):
    new_password: str

class UserOut(BaseModel):
    id: UUIDStr
    full_name: str
    email: str
    role: str
    is_active: bool
    last_login: datetime.datetime | None = None
    created_at: datetime.datetime
    
    model_config = ConfigDict(from_attributes=True)

class TokenOut(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str
    user: UserOut

# Dependency to fetch the current logged-in user
async def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    db: AsyncSession = Depends(get_db)
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decode_jwt(token)
        user_id_str = payload.get("sub")
        if user_id_str is None:
            raise credentials_exception
        user_uuid = uuid.UUID(user_id_str)
    except Exception:
        raise credentials_exception
        
    stmt = select(User).filter(User.id == user_uuid)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    
    if user is None:
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user account"
        )
        
    user.last_activity = datetime.datetime.utcnow()
    await db.commit()
    await db.refresh(user)
    
    return user

# Closure for role authorization checking
def require_role(allowed_roles: list[str]):
    async def role_dependency(
        current_user: Annotated[User, Depends(get_current_user)]
    ) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Action requires one of the following roles: {', '.join(allowed_roles)}"
            )
        return current_user
    return role_dependency

async def get_current_organization(
    current_user: Annotated[User, Depends(get_current_user)]
):
    """Returns the organization_id of the current user. SUPER_ADMIN is handled in the endpoints."""
    if current_user.role != "SUPER_ADMIN" and current_user.organization_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User does not belong to any organization. Contact administrator."
        )
    return current_user.organization_id

# Register Endpoint
@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(user_in: UserRegister, db: AsyncSession = Depends(get_db)):
    # Check if email is already taken
    stmt = select(User).filter(User.email == user_in.email)
    result = await db.execute(stmt)
    existing = result.scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email is already registered"
        )
        
    # Validate role type
    valid_roles = ["SUPER_ADMIN", "INSURANCE_ANALYST", "DISTRICT_OFFICER", "AUDITOR"]
    role = user_in.role.upper()
    if role not in valid_roles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid user role. Allowed: {', '.join(valid_roles)}"
        )
        
    db_user = User(
        full_name=user_in.full_name,
        email=user_in.email,
        hashed_password=hash_password(user_in.password),
        role=role,
        is_active=True
    )
    db.add(db_user)
    await db.commit()
    await db.refresh(db_user)
    return db_user

# Login / Token Endpoint
@router.post("/login", response_model=TokenOut)
async def login(user_in: UserLogin, db: AsyncSession = Depends(get_db)):
    stmt = select(User).filter(User.email == user_in.username)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    
    if not user or not verify_password(user_in.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user account"
        )
        
    user.last_login = datetime.datetime.utcnow()
    user.last_activity = datetime.datetime.utcnow()
    await db.commit()
    await db.refresh(user)
        
    # Sign token containing ID and Role
    token_payload = {
        "sub": str(user.id),
        "role": user.role,
        "email": user.email,
        "name": user.full_name
    }
    access_token = create_access_token(token_payload)
    refresh_token = create_refresh_token(token_payload)
    
    return TokenOut(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=UserOut.model_validate(user)
    )

@router.post("/refresh", response_model=TokenOut)
async def refresh(refresh_in: TokenRefresh, db: AsyncSession = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
    )
    try:
        payload = decode_jwt(refresh_in.refresh_token)
        user_id_str = payload.get("sub")
        if user_id_str is None:
            raise credentials_exception
        user_uuid = uuid.UUID(user_id_str)
    except Exception:
        raise credentials_exception
        
    stmt = select(User).filter(User.id == user_uuid)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    
    if not user or not user.is_active:
        raise credentials_exception

    token_payload = {
        "sub": str(user.id),
        "role": user.role,
        "email": user.email,
        "name": user.full_name
    }
    access_token = create_access_token(token_payload)
    new_refresh_token = create_refresh_token(token_payload)
    
    user.last_activity = datetime.datetime.utcnow()
    await db.commit()
    
    return TokenOut(
        access_token=access_token,
        refresh_token=new_refresh_token,
        token_type="bearer",
        user=UserOut.model_validate(user)
    )

@router.post("/logout")
async def logout(current_user: Annotated[User, Depends(get_current_user)]):
    # JWTs are stateless in this MVP, so logout is primarily a client-side action.
    # We return success so the frontend knows it can clear tokens.
    return {"message": "Logged out successfully"}

@router.post("/change-password")
async def change_password(passwords: ChangePassword, current_user: Annotated[User, Depends(get_current_user)], db: AsyncSession = Depends(get_db)):
    if not verify_password(passwords.old_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect old password"
        )
    current_user.hashed_password = hash_password(passwords.new_password)
    await db.commit()
    return {"message": "Password updated successfully"}

# Current User Profile Endpoint
@router.get("/me", response_model=UserOut)
async def me(current_user: Annotated[User, Depends(get_current_user)]):
    return current_user

# User Management Endpoints (Admin Only)
@router.get("/users", response_model=list[UserOut])
async def list_users(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["SUPER_ADMIN"]))
):
    stmt = select(User).order_by(User.created_at.desc())
    res = await db.execute(stmt)
    return res.scalars().all()

@router.post("/users", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def create_user_admin(
    user_in: UserRegister,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["SUPER_ADMIN"]))
):
    # Reuse register logic but without blocking if logged in
    stmt = select(User).filter(User.email == user_in.email)
    result = await db.execute(stmt)
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")
        
    valid_roles = ["SUPER_ADMIN", "INSURANCE_ANALYST", "DISTRICT_OFFICER", "AUDITOR"]
    role = user_in.role.upper()
    if role not in valid_roles:
        raise HTTPException(status_code=400, detail="Invalid role")
        
    db_user = User(
        full_name=user_in.full_name,
        email=user_in.email,
        hashed_password=hash_password(user_in.password),
        role=role,
        is_active=True,
        is_verified=True
    )
    db.add(db_user)
    await db.commit()
    await db.refresh(db_user)
    return db_user

@router.put("/users/{user_id}/role", response_model=UserOut)
async def update_user_role(
    user_id: str,
    role_in: UpdateUserRole,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["SUPER_ADMIN"]))
):
    try:
        user_uuid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID")
        
    valid_roles = ["SUPER_ADMIN", "INSURANCE_ANALYST", "DISTRICT_OFFICER", "AUDITOR"]
    role = role_in.role.upper()
    if role not in valid_roles:
        raise HTTPException(status_code=400, detail="Invalid role")
        
    stmt = select(User).filter(User.id == user_uuid)
    res = await db.execute(stmt)
    target_user = res.scalar_one_or_none()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    target_user.role = role
    await db.commit()
    await db.refresh(target_user)
    return target_user

@router.put("/users/{user_id}/status", response_model=UserOut)
async def update_user_status(
    user_id: str,
    status_in: UpdateUserStatus,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["SUPER_ADMIN"]))
):
    try:
        user_uuid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID")
        
    stmt = select(User).filter(User.id == user_uuid)
    res = await db.execute(stmt)
    target_user = res.scalar_one_or_none()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    target_user.is_active = status_in.is_active
    await db.commit()
    await db.refresh(target_user)
    return target_user

@router.put("/users/{user_id}/reset-password")
async def reset_user_password(
    user_id: str,
    reset_in: ResetUserPassword,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["SUPER_ADMIN"]))
):
    try:
        user_uuid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID")
        
    stmt = select(User).filter(User.id == user_uuid)
    res = await db.execute(stmt)
    target_user = res.scalar_one_or_none()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    target_user.hashed_password = hash_password(reset_in.new_password)
    await db.commit()
    return {"message": "Password reset successfully"}

@router.delete("/users/{user_id}")
async def delete_user(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(["SUPER_ADMIN"]))
):
    try:
        user_uuid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid UUID")
        
    stmt = select(User).filter(User.id == user_uuid)
    res = await db.execute(stmt)
    target_user = res.scalar_one_or_none()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    if target_user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
        
    await db.delete(target_user)
    await db.commit()
    return {"message": "User deleted successfully"}
