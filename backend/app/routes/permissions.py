from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import Permission, UserRole, PermissionModule
from app.schemas import PermissionCreate, PermissionResponse, PermissionUpdate
from app.dependencies import get_current_admin, get_current_user, verify_same_neighborhood


router = APIRouter(prefix="/permissions", tags=["Permissions"])


@router.post("/", response_model=PermissionResponse, status_code=status.HTTP_201_CREATED)
async def create_permission(
    permission_data: PermissionCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin)  # Only ADMIN can create permissions
):
    """
    Create a new permission configuration for a role and module.
    
    Only ADMIN users can configure permissions.
    Each combination of neighborhood + role + module must be unique.
    """
    # ADMIN puede configurar permisos para cualquier barrio (sin restricción)
    
    # Check if permission already exists for this combination
    existing = db.query(Permission).filter(
        Permission.neighborhood_id == permission_data.neighborhood_id,
        Permission.role == permission_data.role,
        Permission.module == permission_data.module
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Permission already exists for {permission_data.role.value} role in module {permission_data.module.value}"
        )
    
    # Create new permission
    new_permission = Permission(
        neighborhood_id=permission_data.neighborhood_id,
        role=permission_data.role,
        module=permission_data.module,
        can_read=permission_data.can_read,
        can_create=permission_data.can_create,
        can_update=permission_data.can_update,
        can_delete=permission_data.can_delete
    )
    
    db.add(new_permission)
    db.commit()
    db.refresh(new_permission)
    
    return new_permission


@router.get("/", response_model=List[PermissionResponse])
async def list_permissions(
    role: UserRole = None,
    module: PermissionModule = None,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    List all permissions for the current user's neighborhood.
    
    Optional filters:
    - role: Filter by specific role
    - module: Filter by specific module
    """
    # ADMIN ve permisos de todos los barrios, otros roles solo de su barrio
    if current_user.role == UserRole.ADMIN:
        query = db.query(Permission)
    else:
        query = db.query(Permission).filter(
            Permission.neighborhood_id == current_user.neighborhood_id
        )
    
    if role:
        query = query.filter(Permission.role == role)
    
    if module:
        query = query.filter(Permission.module == module)
    
    permissions = query.all()
    return permissions


@router.get("/{permission_id}", response_model=PermissionResponse)
async def get_permission(
    permission_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Get a specific permission by ID.
    """
    permission = db.query(Permission).filter(Permission.id == permission_id).first()
    
    if not permission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Permission with id {permission_id} not found"
        )
    
    # Verify neighborhood (except for ADMIN)
    if current_user.role != UserRole.ADMIN:
        verify_same_neighborhood(current_user, permission.neighborhood_id)
    
    return permission


@router.patch("/{permission_id}", response_model=PermissionResponse)
async def update_permission(
    permission_id: int,
    permission_update: PermissionUpdate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin)  # Only ADMIN can update permissions
):
    """
    Update a permission configuration.
    
    Only ADMIN users can update permissions.
    You can modify the action flags (can_read, can_create, can_update, can_delete).
    """
    permission = db.query(Permission).filter(Permission.id == permission_id).first()
    
    if not permission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Permission with id {permission_id} not found"
        )
    
    # Verify neighborhood (except for ADMIN can update any)
    if current_user.role != UserRole.ADMIN:
        verify_same_neighborhood(current_user, permission.neighborhood_id)
    
    # Update fields
    if permission_update.can_read is not None:
        permission.can_read = permission_update.can_read
    if permission_update.can_create is not None:
        permission.can_create = permission_update.can_create
    if permission_update.can_update is not None:
        permission.can_update = permission_update.can_update
    if permission_update.can_delete is not None:
        permission.can_delete = permission_update.can_delete
    
    db.commit()
    db.refresh(permission)
    
    return permission


@router.delete("/{permission_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_permission(
    permission_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin)  # Only ADMIN can delete permissions
):
    """
    Delete a permission configuration.
    
    Only ADMIN users can delete permissions.
    Warning: Deleting a permission will deny access to that module for the role.
    """
    permission = db.query(Permission).filter(Permission.id == permission_id).first()
    
    if not permission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Permission with id {permission_id} not found"
        )
    
    # Verify neighborhood
    verify_same_neighborhood(current_user, permission.neighborhood_id)
    
    db.delete(permission)
    db.commit()
    
    return None


@router.post("/seed", status_code=status.HTTP_201_CREATED)
async def seed_default_permissions(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_admin)  # Only ADMIN can seed permissions
):
    """
    Seed default permissions for all roles in the current neighborhood.
    
    This creates a standard permission set:
    - ADMIN: Full access to all modules
    - WORKER: Read/update visits and tasks
    - CLIENT: Read visits, read tasks, create extra tasks (handled separately)
    
    Use this endpoint to quickly set up permissions for a new neighborhood.
    """
    neighborhood_id = current_user.neighborhood_id
    
    # Default permission configurations
    default_permissions = [
        # ADMIN - Full access to everything
        {"role": UserRole.ADMIN, "module": PermissionModule.NEIGHBORHOODS, "read": True, "create": True, "update": True, "delete": True},
        {"role": UserRole.ADMIN, "module": PermissionModule.USERS, "read": True, "create": True, "update": True, "delete": True},
        {"role": UserRole.ADMIN, "module": PermissionModule.PROPERTIES, "read": True, "create": True, "update": True, "delete": True},
        {"role": UserRole.ADMIN, "module": PermissionModule.VISITS, "read": True, "create": True, "update": True, "delete": True},
        {"role": UserRole.ADMIN, "module": PermissionModule.TASKS, "read": True, "create": True, "update": True, "delete": True},
        {"role": UserRole.ADMIN, "module": PermissionModule.PERMISSIONS, "read": True, "create": True, "update": True, "delete": True},
        
        # WORKER - Can read and update visits/tasks
        {"role": UserRole.WORKER, "module": PermissionModule.VISITS, "read": True, "create": False, "update": True, "delete": False},
        {"role": UserRole.WORKER, "module": PermissionModule.TASKS, "read": True, "create": True, "update": True, "delete": False},
        {"role": UserRole.WORKER, "module": PermissionModule.PROPERTIES, "read": True, "create": False, "update": False, "delete": False},
        
        # CLIENT - Can only read visits and tasks
        {"role": UserRole.CLIENT, "module": PermissionModule.VISITS, "read": True, "create": False, "update": False, "delete": False},
        {"role": UserRole.CLIENT, "module": PermissionModule.TASKS, "read": True, "create": False, "update": False, "delete": False},
        {"role": UserRole.CLIENT, "module": PermissionModule.PROPERTIES, "read": True, "create": False, "update": False, "delete": False},
    ]
    
    created_count = 0
    skipped_count = 0
    
    for perm_config in default_permissions:
        # Check if permission already exists
        existing = db.query(Permission).filter(
            Permission.neighborhood_id == neighborhood_id,
            Permission.role == perm_config["role"],
            Permission.module == perm_config["module"]
        ).first()
        
        if existing:
            skipped_count += 1
            continue
        
        # Create permission
        new_permission = Permission(
            neighborhood_id=neighborhood_id,
            role=perm_config["role"],
            module=perm_config["module"],
            can_read=perm_config["read"],
            can_create=perm_config["create"],
            can_update=perm_config["update"],
            can_delete=perm_config["delete"]
        )
        
        db.add(new_permission)
        created_count += 1
    
    db.commit()
    
    return {
        "message": "Default permissions seeded successfully",
        "created": created_count,
        "skipped": skipped_count,
        "total": len(default_permissions)
    }
