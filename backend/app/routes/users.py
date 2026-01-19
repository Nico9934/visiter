from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, asc, desc
from typing import List, Optional

from app.database import get_db
from app.models import User, UserRole, Neighborhood
from app.schemas import UserCreate, UserUpdate, UserResponse, ChangePasswordRequest, ResetPasswordRequest
from app.dependencies import get_current_user, get_password_hash, has_permission, verify_password
from app.models import PermissionModule


router = APIRouter(prefix="/users", tags=["Users"])

print(f"🔧 Users router initialized: {router}")
print(f"🔧 Users router routes: {[route.path for route in router.routes]}")


@router.get("/", response_model=List[UserResponse])
async def get_users(
    search: Optional[str] = Query(None, description="Buscar por email"),
    active: Optional[bool] = Query(None, description="Filtrar por estado activo/inactivo. None = todos"),
    role: Optional[UserRole] = Query(None, description="Filtrar por rol"),
    skip: int = Query(0, ge=0, description="Registros a saltar"),
    limit: int = Query(100, ge=1, le=1000, description="Cantidad de registros"),
    order_by: Optional[str] = Query(None, description="Campo para ordenar: email, role, created_at"),
    order_desc: bool = Query(False, description="Ordenar descendente"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get all users with filters.
    ADMIN can see all users in their neighborhood.
    """
    print(f"\n🔍 GET /users/ - Params: search={search}, active={active}, role={role}")
    print(f"👤 Current user: {current_user.email if current_user else 'None'}")
    
    # Verificar permisos
    has_permission(current_user, PermissionModule.USERS, "read", db)
    
    # ADMIN ve todos los usuarios de TODOS los barrios
    if current_user.role == UserRole.ADMIN:
        query = db.query(User)
    else:
        # Otros roles no deberían acceder, pero por si acaso
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to view users"
        )
    
    # Filtro por estado activo
    if active is not None:
        query = query.filter(User.active == active)
    
    # Filtro por rol
    if role:
        query = query.filter(User.role == role)
    
    # Búsqueda por email
    if search:
        query = query.filter(User.email.ilike(f"%{search}%"))
    
    # Ordenamiento
    if order_by:
        order_column = getattr(User, order_by, None)
        if order_column is not None:
            query = query.order_by(desc(order_column) if order_desc else asc(order_column))
    else:
        query = query.order_by(asc(User.email))
    
    # Paginación
    users = query.offset(skip).limit(limit).all()
    
    return users


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get user by ID.
    """
    has_permission(current_user, PermissionModule.USERS, "read", db)
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # ADMIN puede ver usuarios de cualquier barrio (no hay restricción)
    
    return user


@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    user_data: UserCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new user.
    Only ADMIN can create users in their neighborhood.
    """
    has_permission(current_user, PermissionModule.USERS, "create", db)
    
    # Verificar que el email no exista
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # El neighborhood_id debe ser el del ADMIN que crea el usuario
    # o puede especificarse si es superadmin (futuro)
    neighborhood_id = user_data.neighborhood_id or current_user.neighborhood_id
    
    # Verificar que el barrio exista
    neighborhood = db.query(Neighborhood).filter(Neighborhood.id == neighborhood_id).first()
    if not neighborhood:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Neighborhood not found"
        )
    
    # ADMIN puede crear usuarios en cualquier barrio (no hay restricción de neighborhood)
    
    # Crear usuario
    new_user = User(
        email=user_data.email,
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        hashed_password=get_password_hash(user_data.password),
        role=user_data.role,
        neighborhood_id=neighborhood_id,
        must_change_password=True  # Usuario debe cambiar contraseña en primer login
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    return new_user


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: int,
    user_data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update user information.
    ADMIN can update users in their neighborhood.
    """
    has_permission(current_user, PermissionModule.USERS, "update", db)
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # ADMIN puede editar usuarios de cualquier barrio (sin restricción)
    
    # Verificar email único si se cambia
    if user_data.email and user_data.email != user.email:
        existing = db.query(User).filter(User.email == user_data.email).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already in use"
            )
        user.email = user_data.email
    
    # Actualizar campos
    if user_data.first_name:
        user.first_name = user_data.first_name
    
    if user_data.last_name:
        user.last_name = user_data.last_name
    
    if user_data.role:
        user.role = user_data.role
    
    if user_data.password:
        user.hashed_password = get_password_hash(user_data.password)
        # Si admin resetea contraseña, marcar para cambio
        if user_data.password and user_id != current_user.id:
            user.must_change_password = True
    
    if user_data.neighborhood_id:
        # ADMIN puede cambiar usuarios a cualquier barrio
        user.neighborhood_id = user_data.neighborhood_id
    
    if user_data.active is not None:
        user.active = user_data.active
    
    if user_data.must_change_password is not None:
        user.must_change_password = user_data.must_change_password
    
    db.commit()
    db.refresh(user)
    
    return user


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Soft-delete (deactivate) a user.
    ADMIN can deactivate users from their neighborhood.
    Cannot deactivate yourself.
    """
    has_permission(current_user, PermissionModule.USERS, "delete", db)
    
    # No puede desactivarse a sí mismo
    if user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot deactivate yourself"
        )
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # ADMIN puede desactivar usuarios de cualquier barrio
    
    # Soft delete: marcar como inactivo
    user.active = False
    db.commit()
    
    return None


@router.post("/me/change-password", status_code=status.HTTP_200_OK)
async def change_own_password(
    password_data: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Change current user's password.
    User must provide current password for verification.
    Sets must_change_password to False after successful change.
    """
    # Verificar contraseña actual
    if not verify_password(password_data.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect"
        )
    
    # Cambiar contraseña
    current_user.hashed_password = get_password_hash(password_data.new_password)
    current_user.must_change_password = False
    db.commit()
    
    return {"message": "Password changed successfully"}


@router.post("/{user_id}/reset-password", status_code=status.HTTP_200_OK)
async def reset_user_password(
    user_id: int,
    password_data: ResetPasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Reset another user's password (ADMIN only).
    Sets must_change_password to True so user must change it on next login.
    """
    has_permission(current_user, PermissionModule.USERS, "update", db)
    
    # No puede resetear su propia contraseña con este endpoint
    if user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Use /me/change-password to change your own password"
        )
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # ADMIN puede resetear passwords de usuarios de cualquier barrio
    
    # Resetear contraseña y marcar para cambio obligatorio
    user.hashed_password = get_password_hash(password_data.new_password)
    user.must_change_password = True
    db.commit()
    
    return {"message": f"Password reset successfully for user {user.email}"}

