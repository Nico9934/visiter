"""add active field to users neighborhoods and properties

Revision ID: 98740bbed7bf
Revises: 
Create Date: 2026-01-15 21:23:16.762845

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '98740bbed7bf'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add active column to neighborhoods table
    op.add_column('neighborhoods', sa.Column('active', sa.Boolean(), nullable=False, server_default='true'))
    op.create_index(op.f('ix_neighborhoods_active'), 'neighborhoods', ['active'], unique=False)
    
    # Add active column to users table
    op.add_column('users', sa.Column('active', sa.Boolean(), nullable=False, server_default='true'))
    op.create_index(op.f('ix_users_active'), 'users', ['active'], unique=False)
    
    # Add active column to properties table
    op.add_column('properties', sa.Column('active', sa.Boolean(), nullable=False, server_default='true'))
    op.create_index(op.f('ix_properties_active'), 'properties', ['active'], unique=False)


def downgrade() -> None:
    # Remove active column from properties table
    op.drop_index(op.f('ix_properties_active'), table_name='properties')
    op.drop_column('properties', 'active')
    
    # Remove active column from users table
    op.drop_index(op.f('ix_users_active'), table_name='users')
    op.drop_column('users', 'active')
    
    # Remove active column from neighborhoods table
    op.drop_index(op.f('ix_neighborhoods_active'), table_name='neighborhoods')
    op.drop_column('neighborhoods', 'active')
