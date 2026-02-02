from pydantic import BaseModel, EmailStr, Field, ConfigDict
from datetime import datetime
from typing import Optional, List
from app.models import UserRole, VisitStatus, ExtraStatus, TaskStatus, PermissionModule


# ==================== Permission Schemas ====================
class PermissionBase(BaseModel):
    """Base schema for Permission."""
    role: UserRole
    module: PermissionModule
    can_read: bool = False
    can_create: bool = False
    can_update: bool = False
    can_delete: bool = False


class PermissionCreate(PermissionBase):
    """Schema for creating a new permission."""
    neighborhood_id: int = Field(..., gt=0, description="Neighborhood ID this permission applies to")


class PermissionUpdate(BaseModel):
    """Schema for updating a permission."""
    can_read: Optional[bool] = None
    can_create: Optional[bool] = None
    can_update: Optional[bool] = None
    can_delete: Optional[bool] = None


class PermissionResponse(PermissionBase):
    """Schema for permission response."""
    id: int
    neighborhood_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ==================== Neighborhood Schemas ====================
class NeighborhoodBase(BaseModel):
    """Base schema for Neighborhood."""
    name: str = Field(..., min_length=1, max_length=100, description="Neighborhood name")
    address: Optional[str] = Field(None, max_length=200, description="Neighborhood address")
    city: Optional[str] = Field(None, max_length=100, description="City")
    phone: Optional[str] = Field(None, max_length=20, description="Contact phone")


class NeighborhoodCreate(NeighborhoodBase):
    """Schema for creating a new neighborhood."""
    pass


class NeighborhoodUpdate(BaseModel):
    """Schema for updating a neighborhood."""
    name: Optional[str] = Field(None, min_length=1, max_length=100, description="Neighborhood name")
    address: Optional[str] = Field(None, max_length=200, description="Neighborhood address")
    city: Optional[str] = Field(None, max_length=100, description="City")
    phone: Optional[str] = Field(None, max_length=20, description="Contact phone")
    active: Optional[bool] = Field(None, description="Active status")


class NeighborhoodResponse(NeighborhoodBase):
    """Schema for neighborhood response."""
    id: int
    active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ==================== User Schemas ====================
class UserBase(BaseModel):
    """Base schema for User."""
    email: EmailStr
    first_name: str = Field(..., min_length=1, max_length=100, description="First name")
    last_name: str = Field(..., min_length=1, max_length=100, description="Last name")
    role: UserRole


class UserCreate(UserBase):
    """Schema for creating a new user."""
    password: str = Field(..., min_length=8, description="User password (min 8 characters)")
    neighborhood_id: Optional[int] = Field(None, gt=0, description="Neighborhood ID the user belongs to")


class UserUpdate(BaseModel):
    """Schema for updating a user."""
    email: Optional[EmailStr] = None
    first_name: Optional[str] = Field(None, min_length=1, max_length=100, description="First name")
    last_name: Optional[str] = Field(None, min_length=1, max_length=100, description="Last name")
    password: Optional[str] = Field(None, min_length=8, description="User password (min 8 characters)")
    role: Optional[UserRole] = None
    neighborhood_id: Optional[int] = Field(None, gt=0, description="Neighborhood ID")
    active: Optional[bool] = Field(None, description="Active status")
    must_change_password: Optional[bool] = Field(None, description="Must change password on next login")


class NeighborhoodInfo(BaseModel):
    """Minimal neighborhood info for nested responses."""
    id: int
    name: str
    
    model_config = ConfigDict(from_attributes=True)


class UserInfo(BaseModel):
    """Minimal user info for nested responses."""
    id: int
    email: EmailStr
    first_name: str
    last_name: str
    
    model_config = ConfigDict(from_attributes=True)


class PropertyInfo(BaseModel):
    """Minimal property info for nested responses."""
    id: int
    address: str
    lot_number: str
    block_number: str
    owner: Optional["UserInfo"] = None
    neighborhood: Optional["NeighborhoodInfo"] = None
    
    model_config = ConfigDict(from_attributes=True)


class UserResponse(UserBase):
    """Schema for user response."""
    id: int
    neighborhood_id: Optional[int] = None  # Workers no tienen barrio, solo tareas asignadas
    neighborhood: Optional[NeighborhoodInfo] = None
    active: bool
    must_change_password: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class UserLogin(BaseModel):
    """Schema for user login."""
    email: EmailStr
    password: str


class ChangePasswordRequest(BaseModel):
    """Schema for changing user's own password."""
    current_password: str = Field(..., description="Current password")
    new_password: str = Field(..., min_length=8, description="New password (min 8 characters)")


class ResetPasswordRequest(BaseModel):
    """Schema for admin resetting another user's password."""
    new_password: str = Field(..., min_length=8, description="New password (min 8 characters)")


# ==================== Property Schemas ====================
class PropertyBase(BaseModel):
    """Base schema for Property."""
    lot_number: str = Field(..., min_length=1, max_length=50)
    block_number: str = Field(..., min_length=1, max_length=50)
    address: str = Field(..., min_length=1, max_length=200)


class PropertyCreate(PropertyBase):
    """Schema for creating a new property."""
    owner_id: int = Field(..., gt=0, description="Owner user ID")
    neighborhood_id: int = Field(..., gt=0, description="Neighborhood ID")


class PropertyUpdate(BaseModel):
    """Schema for updating a property."""
    lot_number: Optional[str] = Field(None, min_length=1, max_length=50)
    block_number: Optional[str] = Field(None, min_length=1, max_length=50)
    address: Optional[str] = Field(None, min_length=1, max_length=200)
    owner_id: Optional[int] = Field(None, gt=0, description="Owner user ID")


class PropertyResponse(PropertyBase):
    """Schema for property response."""
    id: int
    owner_id: int
    neighborhood_id: int
    active: bool
    created_at: datetime
    owner: Optional[UserInfo] = None
    neighborhood: Optional[NeighborhoodInfo] = None

    model_config = ConfigDict(from_attributes=True)


# ==================== Visit Schemas ====================
class VisitBase(BaseModel):
    """Base schema for Visit."""
    scheduled_date: datetime = Field(..., description="Scheduled date and time for the visit")


class VisitCreate(VisitBase):
    """
    Schema for creating a new visit.
    Workers are assigned at the task level, not visit level.
    """
    property_id: int = Field(..., gt=0, description="Property ID to visit")


class VisitUpdate(BaseModel):
    """Schema for updating a visit."""
    scheduled_date: Optional[datetime] = None
    status: Optional[VisitStatus] = None


class VisitResponse(VisitBase):
    """Schema for visit response."""
    id: int
    property_id: int
    status: VisitStatus
    created_at: datetime
    updated_at: datetime
    property: Optional["PropertyInfo"] = None
    tasks: Optional[List["TaskInfo"]] = None

    model_config = ConfigDict(from_attributes=True)


class VisitInfo(BaseModel):
    """Minimal visit info for nested responses."""
    id: int
    scheduled_date: datetime
    status: VisitStatus
    property: Optional["PropertyInfo"] = None
    worker: Optional["UserInfo"] = None
    
    model_config = ConfigDict(from_attributes=True)


class VisitDetailResponse(VisitResponse):
    """Schema for detailed visit response including tasks."""
    tasks: List["TaskResponse"] = []

    model_config = ConfigDict(from_attributes=True)


# ==================== Task Schemas ====================
class TaskBase(BaseModel):
    """Base schema for Task."""
    description: str = Field(..., min_length=1, max_length=500, description="Task description")


class TaskInfo(BaseModel):
    """Minimal task info for nested responses (sin visit para evitar referencias circulares)."""
    id: int
    description: str
    worker_id: Optional[int] = None
    is_extra: bool
    status: TaskStatus
    worker: Optional["UserInfo"] = None
    
    model_config = ConfigDict(from_attributes=True)


class TaskCreate(TaskBase):
    """Schema for creating a regular task."""
    visit_id: int = Field(..., gt=0, description="Visit ID this task belongs to")
    worker_id: int = Field(..., gt=0, description="Worker ID assigned to this task (required)")


class TaskExtraCreate(TaskBase):
    """
    Schema for creating an extra task.
    Clients can request additional work through this endpoint.
    """
    visit_id: int = Field(..., gt=0, description="Visit ID this extra task is for")
    worker_id: int = Field(..., gt=0, description="Worker ID assigned to this task (required)")
    photo_url: Optional[str] = Field(None, description="Optional photo URL from Supabase")


class TaskUpdate(BaseModel):
    """Schema for updating a task."""
    description: Optional[str] = Field(None, min_length=1, max_length=500)
    worker_id: Optional[int] = Field(None, gt=0, description="Worker ID assigned to this task")
    status: Optional[TaskStatus] = None  # 🆕 Nuevo: cambiar estado de tarea
    extra_status: Optional[ExtraStatus] = None  # Deprecado, usar status
    cost: Optional[int] = Field(None, ge=0, description="Costo en centavos")  # 🆕 Nuevo
    photo_url: Optional[str] = None


class TaskResponse(TaskBase):
    """Schema for task response."""
    id: int
    visit_id: int
    worker_id: Optional[int] = None
    is_extra: bool
    status: TaskStatus  # 🆕 Nuevo: estado de la tarea
    extra_status: Optional[ExtraStatus] = None  # Deprecado, mantener por compatibilidad
    cost: Optional[int] = None  # 🆕 Nuevo: costo en centavos
    photo_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    visit: Optional["VisitInfo"] = None
    worker: Optional["UserInfo"] = None

    model_config = ConfigDict(from_attributes=True)


# ==================== Authentication Schemas ====================
class Token(BaseModel):
    """Schema for JWT token response."""
    access_token: str
    token_type: str = "bearer"
    must_change_password: bool = False


class TokenData(BaseModel):
    """Schema for token payload data."""
    email: Optional[str] = None
    role: Optional[UserRole] = None
    neighborhood_id: Optional[int] = None


# Resolver referencias forward para evitar errores de Pydantic
UserResponse.model_rebuild()
PropertyResponse.model_rebuild()
VisitResponse.model_rebuild()
VisitInfo.model_rebuild()
TaskResponse.model_rebuild()
TaskInfo.model_rebuild()
