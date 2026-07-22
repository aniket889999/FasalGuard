"""initial

Revision ID: 001
Revises: 
Create Date: 2026-06-17 14:15:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
import geoalchemy2

# revision identifiers, used by Alembic.
revision: str = '001'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    tables = inspector.get_table_names()

    # 1. Enable PostGIS extension on PostgreSQL if applicable
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        op.execute("CREATE EXTENSION IF NOT EXISTS postgis")
        
    # 2. Create plots table
    if 'plots' not in tables:
        op.create_table(
            'plots',
            sa.Column('id', sa.UUID(), nullable=False),
            sa.Column('farmer_name', sa.String(), nullable=False),
            sa.Column('district', sa.String(), nullable=False),
            sa.Column('crop_type', sa.String(), nullable=False),
            sa.Column('area_ha', sa.Float(), nullable=False),
            sa.Column('boundary', sa.String(), nullable=False),
            sa.Column('created_at', sa.DateTime(), nullable=False),
            sa.PrimaryKeyConstraint('id')
        )
    
    # 3. Create assessments table
    if 'assessments' not in tables:
        op.create_table(
            'assessments',
            sa.Column('id', sa.UUID(), nullable=False),
            sa.Column('plot_id', sa.UUID(), nullable=False),
            sa.Column('ndvi_before', sa.Float(), nullable=False),
            sa.Column('ndvi_after', sa.Float(), nullable=False),
            sa.Column('loss_pct', sa.Float(), nullable=False),
            sa.Column('triggered', sa.Boolean(), nullable=False),
            sa.Column('severity', sa.String(), nullable=False),
            sa.Column('confidence_score', sa.Float(), nullable=True),
            sa.Column('confidence_level', sa.String(), nullable=True),
            sa.Column('confidence_sources', sa.String(), nullable=True),
            sa.Column('created_at', sa.DateTime(), nullable=False),
            sa.ForeignKeyConstraint(['plot_id'], ['plots.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id')
        )

    # 4. Create payouts table
    if 'payouts' not in tables:
        op.create_table(
            'payouts',
            sa.Column('id', sa.UUID(), nullable=False),
            sa.Column('assessment_id', sa.UUID(), nullable=False),
            sa.Column('amount_inr', sa.Float(), nullable=False),
            sa.Column('status', sa.String(), nullable=False),
            sa.Column('transaction_ref', sa.String(), nullable=True),
            sa.Column('created_at', sa.DateTime(), nullable=False),
            sa.ForeignKeyConstraint(['assessment_id'], ['assessments.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id'),
            sa.UniqueConstraint('assessment_id')
        )


def downgrade() -> None:
    op.drop_table('payouts')
    # Drop enum type on PostgreSQL if downgrading
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        sa.Enum(name='payout_status_enum').drop(bind, checkfirst=True)
    op.drop_table('assessments')
    op.drop_table('plots')
