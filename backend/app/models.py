from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum as SQLEnum, Boolean, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from datetime import datetime
import enum

from app.database import Base


class UserRole(str, enum.Enum):
    """User roles in the system."""
    ADMIN = "ADMIN"
    WORKER = "WORKER"
    CLIENT = "CLIENT"


class PermissionModule(str, enum.Enum):
    """Available modules in the system for permission control."""
    NEIGHBORHOODS = "neighborhoods"
    USERS = "users"
    PROPERTIES = "properties"
    VISITS = "visits"
    TASKS = "tasks"
    PERMISSIONS = "permissions"


class VisitStatus(str, enum.Enum):
    """Visit status types."""
    PLANNED = "PLANNED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"


class TaskStatus(str, enum.Enum):
    """Task status types for all tasks (regular and extra)."""
    DRAFT = "DRAFT"           # Borrador - Admin creó pero no aprobó todavía
    PENDING = "PENDING"       # Pendiente - Cliente solicitó, esperando aprobación
    APPROVED = "APPROVED"     # Aprobada - Lista para ejecutar
    REJECTED = "REJECTED"     # Rechazada
    COMPLETED = "COMPLETED"   # Completada - Worker terminó el trabajo


class ExtraStatus(str, enum.Enum):
    """Extra task status types (deprecated - usar TaskStatus)."""
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class Neighborhood(Base):
    """
    Neighborhood model for multi-tenant architecture.
    Each neighborhood represents a separate tenant in the SaaS application.
    """
    __tablename__ = "neighborhoods"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, unique=True, index=True)
    address = Column(String, nullable=True)
    city = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    active = Column(Boolean, nullable=False, default=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    users = relationship("User", back_populates="neighborhood", cascade="all, delete-orphan")
    properties = relationship("Property", back_populates="neighborhood", cascade="all, delete-orphan")
    permissions = relationship("Permission", back_populates="neighborhood", cascade="all, delete-orphan")


class Permission(Base):
    """
    Permission model for granular access control.
    Defines what actions a role can perform on each module within a neighborhood.
    """
    __tablename__ = "permissions"
    __table_args__ = (
        UniqueConstraint('neighborhood_id', 'role', 'module', name='uq_neighborhood_role_module'),
    )

    id = Column(Integer, primary_key=True, index=True)
    neighborhood_id = Column(Integer, ForeignKey("neighborhoods.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(SQLEnum(UserRole), nullable=False, index=True)
    module = Column(SQLEnum(PermissionModule), nullable=False, index=True)
    
    # Actions
    can_read = Column(Boolean, nullable=False, default=False)
    can_create = Column(Boolean, nullable=False, default=False)
    can_update = Column(Boolean, nullable=False, default=False)
    can_delete = Column(Boolean, nullable=False, default=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    neighborhood = relationship("Neighborhood", back_populates="permissions")


class User(Base):
    """
    User model with role-based access control.
    Users belong to a specific neighborhood (tenant isolation).
    """
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, nullable=False, unique=True, index=True)
    hashed_password = Column(String, nullable=False)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    role = Column(SQLEnum(UserRole), nullable=False, index=True)
    # Workers no tienen barrio (nullable=True), solo tareas asignadas
    # Admins y Clients deben tener barrio
    neighborhood_id = Column(Integer, ForeignKey("neighborhoods.id", ondelete="CASCADE"), nullable=True, index=True)
    active = Column(Boolean, nullable=False, default=True, index=True)
    must_change_password = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    neighborhood = relationship("Neighborhood", back_populates="users")
    owned_properties = relationship("Property", back_populates="owner", cascade="all, delete-orphan")
    assigned_tasks = relationship("Task", back_populates="worker", foreign_keys="Task.worker_id")


class Property(Base):
    """
    Property model representing real estate units in a neighborhood.
    Each property has a unique combination of lot and block numbers within a neighborhood.
    """
    __tablename__ = "properties"

    id = Column(Integer, primary_key=True, index=True)
    lot_number = Column(String, nullable=False, index=True)
    block_number = Column(String, nullable=False, index=True)
    address = Column(String, nullable=False)
    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    neighborhood_id = Column(Integer, ForeignKey("neighborhoods.id", ondelete="CASCADE"), nullable=False, index=True)
    active = Column(Boolean, nullable=False, default=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    owner = relationship("User", back_populates="owned_properties")
    neighborhood = relationship("Neighborhood", back_populates="properties")
    visits = relationship("Visit", back_populates="property", cascade="all, delete-orphan")


class Visit(Base):
    """
    Visit model representing scheduled visits to properties.
    Visits are containers for tasks. Workers are assigned at the task level.
    """
    __tablename__ = "visits"

    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id", ondelete="CASCADE"), nullable=False, index=True)
    scheduled_date = Column(DateTime(timezone=True), nullable=False, index=True)
    status = Column(SQLEnum(VisitStatus), nullable=False, default=VisitStatus.PLANNED, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    property = relationship("Property", back_populates="visits")
    tasks = relationship("Task", back_populates="visit", cascade="all, delete-orphan")


class Task(Base):
    """
    Task model representing work items within a visit.
    Tasks can be regular or extra (additional work requested by clients).
    All tasks now have status workflow: DRAFT → APPROVED → COMPLETED
    Extra tasks go through: PENDING → APPROVED/REJECTED → COMPLETED
    """
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    visit_id = Column(Integer, ForeignKey("visits.id", ondelete="CASCADE"), nullable=False, index=True)
    worker_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    description = Column(String, nullable=False)
    is_extra = Column(Boolean, nullable=False, default=False, index=True)
    
    # 🆕 Nuevo: status para todas las tareas
    status = Column(SQLEnum(TaskStatus), nullable=False, default=TaskStatus.DRAFT, index=True)
    
    # Mantener extra_status por compatibilidad (deprecado)
    extra_status = Column(SQLEnum(ExtraStatus), nullable=True, default=None, index=True)
    
    # 🆕 Nuevo: costo de la tarea (opcional)
    cost = Column(Integer, nullable=True)  # Costo en centavos (ej: 250000 = $2,500.00)
    
    photo_url = Column(String, nullable=True)  # URL to photo stored in Supabase
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    visit = relationship("Visit", back_populates="tasks")
    worker = relationship("User", back_populates="assigned_tasks", foreign_keys=[worker_id])
