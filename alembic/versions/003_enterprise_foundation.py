"""enterprise foundation

Revision ID: 003_enterprise_foundation
Revises: 002_auth_irrigation
Create Date: 2026-06-23 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '003_enterprise_foundation'
down_revision: Union[str, None] = '002'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    tables = inspector.get_table_names()

    # Organizations Table
    if 'organizations' not in tables:
        op.create_table('organizations',
            sa.Column('id', sa.Uuid(), nullable=False),
            sa.Column('name', sa.String(), nullable=False),
            sa.Column('slug', sa.String(), nullable=False),
            sa.Column('type', sa.String(), nullable=False),
            sa.Column('created_at', sa.DateTime(), nullable=False),
            sa.PrimaryKeyConstraint('id'),
            sa.UniqueConstraint('slug')
        )
    
    # Audit Logs
    if 'audit_logs' not in tables:
        op.create_table('audit_logs',
            sa.Column('id', sa.Uuid(), nullable=False),
            sa.Column('organization_id', sa.Uuid(), nullable=True),
            sa.Column('user_id', sa.Uuid(), nullable=True),
            sa.Column('entity_type', sa.String(), nullable=False),
            sa.Column('entity_id', sa.String(), nullable=False),
            sa.Column('action', sa.String(), nullable=False),
            sa.Column('before_json', sa.String(), nullable=True),
            sa.Column('after_json', sa.String(), nullable=True),
            sa.Column('ip_address', sa.String(), nullable=True),
            sa.Column('created_at', sa.DateTime(), nullable=False),
            sa.ForeignKeyConstraint(['organization_id'], ['organizations.id'], ondelete='CASCADE'),
            sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
            sa.PrimaryKeyConstraint('id')
        )
    
    # Activity Logs
    if 'activity_logs' not in tables:
        op.create_table('activity_logs',
            sa.Column('id', sa.Uuid(), nullable=False),
            sa.Column('organization_id', sa.Uuid(), nullable=True),
            sa.Column('user_id', sa.Uuid(), nullable=True),
            sa.Column('activity_type', sa.String(), nullable=False),
            sa.Column('message', sa.String(), nullable=False),
            sa.Column('severity', sa.String(), nullable=False),
            sa.Column('metadata_json', sa.String(), nullable=True),
            sa.Column('created_at', sa.DateTime(), nullable=False),
            sa.ForeignKeyConstraint(['organization_id'], ['organizations.id'], ondelete='CASCADE'),
            sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
            sa.PrimaryKeyConstraint('id')
        )
    
    with op.batch_alter_table('users') as batch_op:
        batch_op.add_column(sa.Column('organization_id', sa.Uuid(), nullable=True))

    with op.batch_alter_table('plots') as batch_op:
        batch_op.add_column(sa.Column('organization_id', sa.Uuid(), nullable=True))

    with op.batch_alter_table('assessments') as batch_op:
        batch_op.add_column(sa.Column('organization_id', sa.Uuid(), nullable=True))

    with op.batch_alter_table('payouts') as batch_op:
        batch_op.add_column(sa.Column('organization_id', sa.Uuid(), nullable=True))

    with op.batch_alter_table('irrigation_advisories') as batch_op:
        batch_op.add_column(sa.Column('organization_id', sa.Uuid(), nullable=True))

    with op.batch_alter_table('farmer_contacts') as batch_op:
        batch_op.add_column(sa.Column('organization_id', sa.Uuid(), nullable=True))


def downgrade() -> None:
    pass
