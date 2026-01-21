"""make_worker_neighborhood_optional

Revision ID: a509302e295a
Revises: 6a701eb3e744
Create Date: 2026-01-21 01:18:30.031359

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'a509302e295a'
down_revision = '6a701eb3e744'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Hacer neighborhood_id nullable para permitir trabajadores globales
    # Los workers pueden trabajar en cualquier barrio
    op.alter_column('users', 'neighborhood_id',
               existing_type=sa.INTEGER(),
               nullable=True)


def downgrade() -> None:
    # Revertir: neighborhood_id NOT NULL
    op.alter_column('users', 'neighborhood_id',
               existing_type=sa.INTEGER(),
               nullable=False)
