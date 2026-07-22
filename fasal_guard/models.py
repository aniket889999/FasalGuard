import uuid
import datetime
from sqlalchemy import String, Float, DateTime, Date, ForeignKey, Boolean, Enum
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship
from geoalchemy2 import Geometry
from typing import List, Optional, Any

from fasal_guard.config import settings

class Base(DeclarativeBase):
    pass

# Dynamically map geometry type based on database URL scheme
if "sqlite" in settings.DATABASE_URL:
    GeometryType = String
else:
    GeometryType = Geometry(geometry_type='POLYGON', srid=4326)

class Organization(Base):
    __tablename__ = 'organizations'
    
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String, nullable=False)
    slug: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    type: Mapped[str] = mapped_column(String, nullable=False)  # insurance_company, government, demo
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    
    users: Mapped[List['User']] = relationship(back_populates='organization')
    plots: Mapped[List['Plot']] = relationship(back_populates='organization')


class Plot(Base):
    __tablename__ = 'plots'
    
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey('organizations.id', ondelete='CASCADE'), nullable=True)
    farmer_name: Mapped[str] = mapped_column(String, nullable=False)
    district: Mapped[str] = mapped_column(String, nullable=False)
    crop_type: Mapped[str] = mapped_column(String, nullable=False)
    area_ha: Mapped[float] = mapped_column(Float, nullable=False)
    boundary: Mapped[Any] = mapped_column(GeometryType, nullable=False)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    
    organization: Mapped[Optional['Organization']] = relationship(back_populates='plots')
    assessments: Mapped[List['Assessment']] = relationship(
        back_populates='plot', cascade='all, delete-orphan'
    )
    advisories: Mapped[List['IrrigationAdvisory']] = relationship(
        back_populates='plot', cascade='all, delete-orphan'
    )
    contact: Mapped[Optional['FarmerContact']] = relationship(
        back_populates='plot', uselist=False, cascade='all, delete-orphan'
    )


class Assessment(Base):
    __tablename__ = 'assessments'
    
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey('organizations.id', ondelete='CASCADE'), nullable=True)
    plot_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey('plots.id', ondelete='CASCADE'), nullable=False
    )
    assessed_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    ndvi_before: Mapped[float] = mapped_column(Float, nullable=False)
    ndvi_after: Mapped[float] = mapped_column(Float, nullable=False)
    ndvi_delta: Mapped[float] = mapped_column(Float, nullable=False)
    loss_pct: Mapped[float] = mapped_column(Float, nullable=False)
    triggered: Mapped[bool] = mapped_column(Boolean, nullable=False)
    satellite_date_before: Mapped[datetime.date] = mapped_column(Date, nullable=False)
    satellite_date_after: Mapped[datetime.date] = mapped_column(Date, nullable=False)
    
    plot: Mapped['Plot'] = relationship(back_populates='assessments')
    payout: Mapped[Optional['Payout']] = relationship(
        back_populates='assessment', uselist=False, cascade='all, delete-orphan'
    )


class Payout(Base):
    __tablename__ = 'payouts'
    
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey('organizations.id', ondelete='CASCADE'), nullable=True)
    assessment_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey('assessments.id', ondelete='CASCADE'), unique=True, nullable=False
    )
    amount_inr: Mapped[float] = mapped_column(Float, nullable=False)
    status: Mapped[str] = mapped_column(
        Enum("pending", "approved", "paid", name="payout_status_enum"),
        default="pending",
        nullable=False
    )
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    
    assessment: Mapped['Assessment'] = relationship(back_populates='payout')


class IrrigationAdvisory(Base):
    __tablename__ = 'irrigation_advisories'
    
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey('organizations.id', ondelete='CASCADE'), nullable=True)
    plot_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey('plots.id', ondelete='CASCADE'), nullable=False
    )
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    
    # Satellite inputs
    sentinel1_vv: Mapped[float] = mapped_column(Float, nullable=False)
    sentinel1_vh: Mapped[float] = mapped_column(Float, nullable=False)
    ndvi: Mapped[float] = mapped_column(Float, nullable=False)
    ndwi: Mapped[float] = mapped_column(Float, nullable=False)
    liss3_band3: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    liss3_band4: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    # Computed outputs
    soil_moisture_pct: Mapped[float] = mapped_column(Float, nullable=False)
    water_deficit_mm: Mapped[float] = mapped_column(Float, nullable=False)
    crop_type_detected: Mapped[str] = mapped_column(String, nullable=False)
    phenological_stage: Mapped[str] = mapped_column(String, nullable=False)
    
    # Advisory output
    alert_level: Mapped[str] = mapped_column(String, nullable=False)
    advisory_text: Mapped[str] = mapped_column(String, nullable=False)
    advisory_hindi: Mapped[str] = mapped_column(String, nullable=False)
    sms_sent: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    sms_sent_at: Mapped[Optional[datetime.datetime]] = mapped_column(DateTime, nullable=True)
    
    plot: Mapped['Plot'] = relationship(back_populates='advisories')


class FarmerContact(Base):
    __tablename__ = 'farmer_contacts'
    
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey('organizations.id', ondelete='CASCADE'), nullable=True)
    plot_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey('plots.id', ondelete='CASCADE'), unique=True, nullable=False
    )
    phone_number: Mapped[str] = mapped_column(String, nullable=False)
    preferred_language: Mapped[str] = mapped_column(String, default="hindi", nullable=False)
    whatsapp_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    sms_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    
    plot: Mapped['Plot'] = relationship(back_populates='contact')


class User(Base):
    __tablename__ = 'users'
    
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey('organizations.id', ondelete='CASCADE'), nullable=True)
    full_name: Mapped[str] = mapped_column(String, nullable=False)
    email: Mapped[str] = mapped_column(String, unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String, nullable=False)
    role: Mapped[str] = mapped_column(String, default="INSURANCE_ANALYST", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    last_login: Mapped[Optional[datetime.datetime]] = mapped_column(DateTime, nullable=True)
    last_activity: Mapped[Optional[datetime.datetime]] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    updated_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    
    organization: Mapped[Optional['Organization']] = relationship(back_populates='users')

class AuditLog(Base):
    __tablename__ = 'audit_logs'
    
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey('organizations.id', ondelete='CASCADE'), nullable=True)
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    entity_type: Mapped[str] = mapped_column(String, nullable=False)
    entity_id: Mapped[str] = mapped_column(String, nullable=False)
    action: Mapped[str] = mapped_column(String, nullable=False) # CREATE, UPDATE, DELETE
    before_json: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    after_json: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    ip_address: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow)

class ActivityLog(Base):
    __tablename__ = 'activity_logs'
    
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey('organizations.id', ondelete='CASCADE'), nullable=True)
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    activity_type: Mapped[str] = mapped_column(String, nullable=False)
    message: Mapped[str] = mapped_column(String, nullable=False)
    severity: Mapped[str] = mapped_column(String, nullable=False) # info, warning, error, success
    metadata_json: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, default=datetime.datetime.utcnow)
