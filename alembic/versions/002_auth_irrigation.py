"""auth and irrigation

Revision ID: 002
Revises: 001
Create Date: 2026-06-22 10:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
import datetime

# revision identifiers, used by Alembic.
revision: str = '002'
down_revision: Union[str, None] = '001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Safely create tables if they don't exist (SQLite doesn't support 'IF NOT EXISTS' in all DDL via Alembic directly,
    # but we can check the engine or just use standard creates. Assuming they might not exist.)
    
    # Check existing tables using inspector
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    tables = inspector.get_table_names()

    if 'users' not in tables:
        op.create_table(
            'users',
            sa.Column('id', sa.UUID(), nullable=False),
            sa.Column('full_name', sa.String(), nullable=False),
            sa.Column('email', sa.String(), nullable=False),
            sa.Column('hashed_password', sa.String(), nullable=False),
            sa.Column('role', sa.String(), nullable=False, server_default='INSURANCE_ANALYST'),
            sa.Column('is_active', sa.Boolean(), nullable=False, server_default='1'),
            sa.Column('is_verified', sa.Boolean(), nullable=False, server_default='0'),
            sa.Column('last_login', sa.DateTime(), nullable=True),
            sa.Column('last_activity', sa.DateTime(), nullable=True),
            sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.PrimaryKeyConstraint('id')
        )
        op.create_index(op.f('ix_users_email'), 'users', ['email'], unique=True)
    else:
        # If 'users' table already exists, we must add the missing columns
        columns = [c['name'] for c in inspector.get_columns('users')]
        if 'is_verified' not in columns:
            op.add_column('users', sa.Column('is_verified', sa.Boolean(), server_default='0', nullable=False))
        if 'last_login' not in columns:
            op.add_column('users', sa.Column('last_login', sa.DateTime(), nullable=True))
        if 'last_activity' not in columns:
            op.add_column('users', sa.Column('last_activity', sa.DateTime(), nullable=True))
        if 'updated_at' not in columns:
            op.add_column('users', sa.Column('updated_at', sa.DateTime(), server_default=sa.func.now(), nullable=False))

    if 'irrigation_advisories' not in tables:
        op.create_table(
            'irrigation_advisories',
            sa.Column('id', sa.UUID(), nullable=False),
            sa.Column('plot_id', sa.UUID(), nullable=False),
            sa.Column('created_at', sa.DateTime(), nullable=False),
            sa.Column('sentinel1_vv', sa.Float(), nullable=False),
            sa.Column('sentinel1_vh', sa.Float(), nullable=False),
            sa.Column('ndvi', sa.Float(), nullable=False),
            sa.Column('ndwi', sa.Float(), nullable=False),
            sa.Column('liss3_band3', sa.Float(), nullable=True),
            sa.Column('liss3_band4', sa.Float(), nullable=True),
            sa.Column('soil_moisture_pct', sa.Float(), nullable=False),
            sa.Column('water_deficit_mm', sa.Float(), nullable=False),
            sa.Column('crop_type_detected', sa.String(), nullable=False),
            sa.Column('phenological_stage', sa.String(), nullable=False),
            sa.Column('alert_level', sa.String(), nullable=False),
            sa.Column('advisory_text', sa.String(), nullable=False),
            sa.Column('advisory_hindi', sa.String(), nullable=False),
            sa.Column('sms_sent', sa.Boolean(), nullable=False),
            sa.Column('sms_sent_at', sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(['plot_id'], ['plots.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id')
        )

    if 'farmer_contacts' not in tables:
        op.create_table(
            'farmer_contacts',
            sa.Column('id', sa.UUID(), nullable=False),
            sa.Column('plot_id', sa.UUID(), nullable=False),
            sa.Column('phone_number', sa.String(), nullable=False),
            sa.Column('preferred_language', sa.String(), nullable=False),
            sa.Column('whatsapp_enabled', sa.Boolean(), nullable=False),
            sa.Column('sms_enabled', sa.Boolean(), nullable=False),
            sa.Column('created_at', sa.DateTime(), nullable=False),
            sa.ForeignKeyConstraint(['plot_id'], ['plots.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id'),
            sa.UniqueConstraint('plot_id')
        )


def downgrade() -> None:
    pass
