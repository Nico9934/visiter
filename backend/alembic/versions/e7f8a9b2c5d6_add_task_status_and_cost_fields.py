"""add task status and cost fields

Revision ID: e7f8a9b2c5d6
Revises: d0d94571d213
Create Date: 2026-01-16 18:30:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'e7f8a9b2c5d6'
down_revision = 'd0d94571d213'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Crear el nuevo enum TaskStatus
    task_status_enum = postgresql.ENUM(
        'DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'COMPLETED',
        name='taskstatus',
        create_type=True
    )
    task_status_enum.create(op.get_bind(), checkfirst=True)
    
    # Agregar columna status con valor default DRAFT para tareas regulares y PENDING para extras
    # Primero agregamos la columna nullable
    op.add_column('tasks', sa.Column('status', sa.Enum('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', name='taskstatus'), nullable=True))
    
    # Actualizar registros existentes:
    # - Tareas extra (is_extra=true) según su extra_status
    # - Tareas regulares (is_extra=false) como APPROVED (ya están en uso)
    op.execute("""
        UPDATE tasks 
        SET status = CASE 
            WHEN is_extra = true THEN 
                CASE extra_status
                    WHEN 'PENDING' THEN 'PENDING'::taskstatus
                    WHEN 'APPROVED' THEN 'APPROVED'::taskstatus
                    WHEN 'REJECTED' THEN 'REJECTED'::taskstatus
                    ELSE 'PENDING'::taskstatus
                END
            ELSE 'APPROVED'::taskstatus
        END
    """)
    
    # Ahora hacer la columna NOT NULL
    op.alter_column('tasks', 'status', nullable=False)
    
    # Agregar columna cost (en centavos, nullable)
    op.add_column('tasks', sa.Column('cost', sa.Integer(), nullable=True))
    
    # Crear índice para el nuevo campo status
    op.create_index(op.f('ix_tasks_status'), 'tasks', ['status'], unique=False)


def downgrade() -> None:
    # Eliminar índice
    op.drop_index(op.f('ix_tasks_status'), table_name='tasks')
    
    # Eliminar columnas
    op.drop_column('tasks', 'cost')
    op.drop_column('tasks', 'status')
    
    # Eliminar el enum TaskStatus
    task_status_enum = postgresql.ENUM('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', name='taskstatus')
    task_status_enum.drop(op.get_bind(), checkfirst=True)
