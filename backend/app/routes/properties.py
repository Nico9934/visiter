from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List

from app.database import get_db
from app.models import Property, User, UserRole, Neighborhood
from app.schemas import PropertyCreate, PropertyUpdate, PropertyResponse
from app.dependencies import get_current_user, has_permission
from app.models import PermissionModule


router = APIRouter(prefix="/properties", tags=["Properties"])


@router.get("/", response_model=List[PropertyResponse])
async def get_properties(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get all properties.
    - ADMIN: ve todas las propiedades de su vecindario
    - WORKER: ve todas las propiedades de su vecindario
    - CLIENT: solo ve sus propias propiedades
    """
    has_permission(current_user, PermissionModule.PROPERTIES, "read", db)
    
    if current_user.role == UserRole.CLIENT:
        # Clientes solo ven sus propias propiedades
        properties = db.query(Property).options(
            joinedload(Property.owner),
            joinedload(Property.neighborhood)
        ).filter(
            Property.owner_id == current_user.id
        ).offset(skip).limit(limit).all()
    elif current_user.role == UserRole.ADMIN:
        # ADMIN ve todas las propiedades de TODOS los barrios
        properties = db.query(Property).options(
            joinedload(Property.owner),
            joinedload(Property.neighborhood)
        ).offset(skip).limit(limit).all()
    else:
        # WORKER ve todas las propiedades de su vecindario
        properties = db.query(Property).options(
            joinedload(Property.owner),
            joinedload(Property.neighborhood)
        ).filter(
            Property.neighborhood_id == current_user.neighborhood_id
        ).offset(skip).limit(limit).all()
    
    return properties


@router.get("/{property_id}", response_model=PropertyResponse)
async def get_property(
    property_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get property by ID.
    """
    has_permission(current_user, PermissionModule.PROPERTIES, "read", db)
    
    prop = db.query(Property).options(
        joinedload(Property.owner),
        joinedload(Property.neighborhood)
    ).filter(Property.id == property_id).first()
    if not prop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found"
        )
    
    # Verificar acceso según rol
    if current_user.role == UserRole.CLIENT:
        if prop.owner_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only access your own properties"
            )
    elif current_user.role == UserRole.WORKER:
        # WORKER solo puede acceder a propiedades de su vecindario
        if prop.neighborhood_id != current_user.neighborhood_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot access properties from other neighborhoods"
            )
    # ADMIN puede acceder a propiedades de cualquier barrio (sin restricción)
    
    return prop


@router.post("/", response_model=PropertyResponse, status_code=status.HTTP_201_CREATED)
async def create_property(
    property_data: PropertyCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new property.
    Only ADMIN can create properties.
    """
    has_permission(current_user, PermissionModule.PROPERTIES, "create", db)
    
    # Verificar que el owner exista y sea del mismo vecindario
    owner = db.query(User).filter(User.id == property_data.owner_id).first()
    if not owner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Owner user not found"
        )
    
    # ADMIN puede asignar propiedad a usuario de cualquier barrio
    # La propiedad pertenece al neighborhood del owner
    new_property = Property(
        lot_number=property_data.lot_number,
        block_number=property_data.block_number,
        address=property_data.address,
        owner_id=property_data.owner_id,
        neighborhood_id=owner.neighborhood_id  # Usar el neighborhood del owner
    )
    
    db.add(new_property)
    db.commit()
    db.refresh(new_property)
    
    return new_property


@router.put("/{property_id}", response_model=PropertyResponse)
async def update_property(
    property_id: int,
    property_data: PropertyUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update property information.
    Only ADMIN can update properties.
    """
    has_permission(current_user, PermissionModule.PROPERTIES, "update", db)
    
    prop = db.query(Property).filter(Property.id == property_id).first()
    if not prop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found"
        )
    
    # ADMIN puede actualizar propiedades de cualquier vecindario
    # WORKER solo puede actualizar propiedades de su vecindario
    if current_user.role == UserRole.WORKER:
        if prop.neighborhood_id != current_user.neighborhood_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot update properties from other neighborhoods"
            )
    
    # Actualizar campos
    if property_data.lot_number is not None:
        prop.lot_number = property_data.lot_number
    
    if property_data.block_number is not None:
        prop.block_number = property_data.block_number
    
    if property_data.address is not None:
        prop.address = property_data.address
    
    if property_data.owner_id is not None:
        # Verificar que el nuevo owner exista
        new_owner = db.query(User).filter(User.id == property_data.owner_id).first()
        if not new_owner:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="New owner user not found"
            )
        # ADMIN puede asignar a cualquier usuario, actualizar neighborhood de la propiedad
        prop.owner_id = property_data.owner_id
        prop.neighborhood_id = new_owner.neighborhood_id
    
    db.commit()
    db.refresh(prop)
    
    return prop


@router.delete("/{property_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_property(
    property_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete a property.
    Only ADMIN can delete properties.
    """
    has_permission(current_user, PermissionModule.PROPERTIES, "delete", db)
    
    prop = db.query(Property).filter(Property.id == property_id).first()
    if not prop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found"
        )
    
    # ADMIN puede eliminar propiedades de cualquier vecindario
    # WORKER solo puede eliminar propiedades de su vecindario (si tiene permiso)
    if current_user.role == UserRole.WORKER:
        if prop.neighborhood_id != current_user.neighborhood_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot delete properties from other neighborhoods"
            )
    
    db.delete(prop)
    db.commit()
    
    return None
