from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from jose import JWTError, jwt
import bcrypt
from datetime import datetime, timedelta
from typing import Optional

from app.database import get_db
from app.config import settings
from app.models import User, UserRole, Permission, PermissionModule
from app.schemas import TokenData


# OAuth2 scheme for token authentication
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain password against a hashed password."""
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))


def get_password_hash(password: str) -> str:
    """Hash a plain password."""
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
    return hashed.decode('utf-8')


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    Create a JWT access token.
    
    Args:
        data: Dictionary containing the claims to encode
        expires_delta: Optional expiration time delta
        
    Returns:
        Encoded JWT token string
    """
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    """
    Dependency to get the current authenticated user from JWT token.
    
    Args:
        token: JWT token from Authorization header
        db: Database session
        
    Returns:
        Current authenticated user
        
    Raises:
        HTTPException: If credentials are invalid or user not found
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        email: str = payload.get("sub")
        role: str = payload.get("role")
        neighborhood_id: int = payload.get("neighborhood_id")
        
        if email is None:
            raise credentials_exception
            
        token_data = TokenData(email=email, role=role, neighborhood_id=neighborhood_id)
    except JWTError:
        raise credentials_exception
    
    user = db.query(User).filter(User.email == token_data.email).first()
    if user is None:
        raise credentials_exception
    
    return user


async def get_current_admin(
    current_user: User = Depends(get_current_user)
) -> User:
    """
    Dependency to ensure the current user has ADMIN role.
    
    Args:
        current_user: Current authenticated user
        
    Returns:
        Current user if they are an admin
        
    Raises:
        HTTPException: If user is not an admin
    """
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions. Admin role required."
        )
    return current_user


async def get_current_client(
    current_user: User = Depends(get_current_user)
) -> User:
    """
    Dependency to ensure the current user has CLIENT role.
    
    Args:
        current_user: Current authenticated user
        
    Returns:
        Current user if they are a client
        
    Raises:
        HTTPException: If user is not a client
    """
    if current_user.role != UserRole.CLIENT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions. Client role required."
        )
    return current_user


async def get_current_worker(
    current_user: User = Depends(get_current_user)
) -> User:
    """
    Dependency to ensure the current user has WORKER role.
    
    Args:
        current_user: Current authenticated user
        
    Returns:
        Current user if they are a worker
        
    Raises:
        HTTPException: If user is not a worker
    """
    if current_user.role != UserRole.WORKER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions. Worker role required."
        )
    return current_user


def verify_same_neighborhood(user: User, resource_neighborhood_id: int) -> bool:
    """
    Verify that a resource belongs to the same neighborhood as the user.
    This ensures tenant isolation in the multi-tenant architecture.
    
    Args:
        user: Current authenticated user
        resource_neighborhood_id: Neighborhood ID of the resource being accessed
        
    Returns:
        True if neighborhood matches
        
    Raises:
        HTTPException: If neighborhoods don't match
    """
    if user.neighborhood_id != resource_neighborhood_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Resource belongs to a different neighborhood."
        )
    return True


def has_permission(user: User, module: PermissionModule, action: str, db: Session) -> bool:
    """
    Check if user has permission for a specific module and action.
    
    Args:
        user: Current authenticated user
        module: The module to check permissions for
        action: The action to check (read, create, update, delete)
        db: Database session
        
    Returns:
        True if user has permission
        
    Raises:
        HTTPException: If user doesn't have permission
    """
    # ADMIN always has full access
    if user.role == UserRole.ADMIN:
        return True
    
    # WORKER - No tienen barrio asignado, solo tareas
    # Pueden leer PROPERTIES, VISITS, TASKS y actualizar VISITS/TASKS
    if user.role == UserRole.WORKER:
        if module in [PermissionModule.PROPERTIES, PermissionModule.VISITS, PermissionModule.TASKS]:
            if action == "read":
                return True
            elif action == "update" and module in [PermissionModule.VISITS, PermissionModule.TASKS]:
                return True
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Workers can only read properties/visits/tasks and update visits/tasks"
        )
    
    # CLIENT y otros roles - Verificar permisos por barrio
    if user.neighborhood_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"{user.role.value} users must be assigned to a neighborhood"
        )
    
    # Query the permission for this user's role and module in their neighborhood
    permission = db.query(Permission).filter(
        Permission.neighborhood_id == user.neighborhood_id,
        Permission.role == user.role,
        Permission.module == module
    ).first()
    
    # If no permission record exists, deny access
    if not permission:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"No permissions configured for {user.role.value} role in module '{module.value}'"
        )
    
    # Check specific action permission
    action_map = {
        "read": permission.can_read,
        "create": permission.can_create,
        "update": permission.can_update,
        "delete": permission.can_delete
    }
    
    if action not in action_map:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid action '{action}'. Must be: read, create, update, or delete"
        )
    
    if not action_map[action]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"You don't have permission to {action} in module '{module.value}'"
        )
    
    return True


def require_permission(module: PermissionModule, action: str):
    """
    Dependency factory to check if user has permission for a specific module and action.
    
    Usage:
        @router.get("/visits/", dependencies=[Depends(require_permission(PermissionModule.VISITS, "read"))])
        
    Args:
        module: The module to check permissions for (visits, tasks, etc.)
        action: The action to check (read, create, update, delete)
        
    Returns:
        Dependency function that validates permissions
    """
    async def permission_checker(
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db)
    ) -> bool:
        # ADMIN always has full access
        if current_user.role == UserRole.ADMIN:
            return True
        
        # Query the permission for this user's role and module in their neighborhood
        permission = db.query(Permission).filter(
            Permission.neighborhood_id == current_user.neighborhood_id,
            Permission.role == current_user.role,
            Permission.module == module
        ).first()
        
        # If no permission record exists, deny access
        if not permission:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"No permissions configured for {current_user.role.value} role in module '{module.value}'"
            )
        
        # Check specific action permission
        action_map = {
            "read": permission.can_read,
            "create": permission.can_create,
            "update": permission.can_update,
            "delete": permission.can_delete
        }
        
        if action not in action_map:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid action '{action}'. Must be: read, create, update, or delete"
            )
        
        if not action_map[action]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"You don't have permission to {action} in module '{module.value}'"
            )
        
        return True
    
    return permission_checker


# ==================== Data Segregation Helpers ====================

def filter_visits_by_role(query, user: User):
    """
    Filter visits query based on user role.
    
    - ADMIN: See all visits
    - WORKER: Only see visits where they have assigned tasks
    - CLIENT: Only see visits to their properties
    
    Args:
        query: SQLAlchemy query object for Visit
        user: Current authenticated user
        
    Returns:
        Filtered query
    """
    from app.models import Visit, Property, Task
    
    if user.role == UserRole.ADMIN:
        # Admin sees everything
        return query
    elif user.role == UserRole.WORKER:
        # Worker sees only visits where they have at least one task assigned
        return query.join(Task).filter(Task.worker_id == user.id)
    elif user.role == UserRole.CLIENT:
        # Client sees only visits to their properties
        return query.join(Property).filter(Property.owner_id == user.id)
    else:
        # Unknown role, return empty
        return query.filter(False)


def filter_tasks_by_role(query, user: User):
    """
    Filter tasks query based on user role.
    
    - ADMIN: See all tasks
    - WORKER: Only see tasks from their assigned visits
    - CLIENT: Only see tasks from visits to their properties
    
    Args:
        query: SQLAlchemy query object for Task
        user: Current authenticated user
        
    Returns:
        Filtered query
    """
    from app.models import Task, Visit, Property
    
    if user.role == UserRole.ADMIN:
        # Admin sees everything
        return query
    elif user.role == UserRole.WORKER:
        # Worker sees only visits where they have assigned tasks
        return query.join(Task).filter(Task.worker_id == user.id)
    elif user.role == UserRole.CLIENT:
        # Client sees only visits to their properties
        return query.join(Property).filter(Property.owner_id == user.id)
    else:
        # Unknown role, return empty
        return query.filter(False)


def filter_properties_by_role(query, user: User):
    """
    Filter properties query based on user role.
    
    - ADMIN: See all properties
    - WORKER: See all properties (read-only for visit context)
    - CLIENT: Only see their own properties
    
    Args:
        query: SQLAlchemy query object for Property
        user: Current authenticated user
        
    Returns:
        Filtered query
    """
    from app.models import Property
    
    if user.role == UserRole.ADMIN:
        # Admin sees everything
        return query
    elif user.role == UserRole.WORKER:
        # Worker can see all properties (read-only, for visit context)
        return query
    elif user.role == UserRole.CLIENT:
        # Client sees only their own properties
        return query.filter(Property.owner_id == user.id)
    else:
        # Unknown role, return empty
        return query.filter(False)


def verify_visit_access(visit, user: User) -> bool:
    """
    Verify if user has access to a specific visit.
    
    Args:
        visit: Visit object
        user: Current authenticated user
        
    Returns:
        True if user has access
        
    Raises:
        HTTPException: If user doesn't have access
    """
    if user.role == UserRole.ADMIN:
        return True
    elif user.role == UserRole.WORKER:
        # Workers can access visits if they're assigned to at least one task in that visit
        has_task = any(task.worker_id == user.id for task in visit.tasks)
        if not has_task:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only access visits where you have assigned tasks"
            )
        return True
    elif user.role == UserRole.CLIENT:
        if visit.property.owner_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only access visits to your properties"
            )
        return True
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid user role"
        )


def verify_task_access(task, user: User) -> bool:
    """
    Verify if user has access to a specific task.
    
    Args:
        task: Task object
        user: Current authenticated user
        
    Returns:
        True if user has access
        
    Raises:
        HTTPException: If user doesn't have access
    """
    if user.role == UserRole.ADMIN:
        return True
    elif user.role == UserRole.WORKER:
        if task.worker_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only access your assigned tasks"
            )
        return True
    elif user.role == UserRole.CLIENT:
        if task.visit.property.owner_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only access tasks from visits to your properties"
            )
        return True
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid user role"
        )


def verify_property_access(property_obj, user: User) -> bool:
    """
    Verify if user has access to a specific property.
    
    Args:
        property_obj: Property object
        user: Current authenticated user
        
    Returns:
        True if user has access
        
    Raises:
        HTTPException: If user doesn't have access
    """
    if user.role == UserRole.ADMIN:
        return True
    elif user.role == UserRole.WORKER:
        # Workers can view properties (read-only)
        return True
    elif user.role == UserRole.CLIENT:
        if property_obj.owner_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only access your own properties"
            )
        return True
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid user role"
        )


def verify_user_can_modify_property(property_obj, user: User) -> bool:
    """
    Verify if user can modify a specific property.
    Only ADMIN can modify any property, CLIENT can modify their own.
    
    Args:
        property_obj: Property object
        user: Current authenticated user
        
    Returns:
        True if user can modify
        
    Raises:
        HTTPException: If user cannot modify
    """
    if user.role == UserRole.ADMIN:
        return True
    elif user.role == UserRole.CLIENT:
        if property_obj.owner_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only modify your own properties"
            )
        return True
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Workers cannot modify properties"
        )
