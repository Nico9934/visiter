"""add_active_field_to_neighborhoods_and_properties

Revision ID: 32c7965dde71
Revises: 98740bbed7bf
Create Date: 2026-01-15 21:25:52.096417

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '32c7965dde71'
down_revision = '98740bbed7bf'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Agregar columna 'active' a la tabla 'neighborhoods'
    op.add_column('neighborhoods', sa.Column('active', sa.Boolean(), nullable=False, server_default='true'))
    
    # Agregar columna 'active' a la tabla 'properties'
    op.add_column('properties', sa.Column('active', sa.Boolean(), nullable=False, server_default='true'))
    
    # Crear índices para mejorar performance en consultas filtradas por active
    op.create_index('ix_neighborhoods_active', 'neighborhoods', ['active'])
    op.create_index('ix_properties_active', 'properties', ['active'])


def downgrade() -> None:
    # Eliminar índices
    op.drop_index('ix_properties_active', table_name='properties')
    op.drop_index('ix_neighborhoods_active', table_name='neighborhoods')
    
    # Eliminar columnas
    op.drop_column('properties', 'active')
    op.drop_column('neighborhoods', 'active')
