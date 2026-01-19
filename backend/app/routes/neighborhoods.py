from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, asc, desc
from typing import List, Optional

from app.database import get_db
from app.models import Neighborhood
from app.schemas import NeighborhoodCreate, NeighborhoodResponse, NeighborhoodUpdate


router = APIRouter(prefix="/neighborhoods", tags=["Neighborhoods"])


@router.get("/", response_model=List[NeighborhoodResponse])
async def get_all_neighborhoods(
    search: Optional[str] = Query(None, description="Buscar en nombre, dirección o ciudad"),
    active: Optional[bool] = Query(None, description="Filtrar por estado activo/inactivo. None = todos"),
    skip: int = Query(0, ge=0, description="Registros a saltar"),
    limit: int = Query(100, ge=1, le=1000, description="Cantidad de registros"),
    order_by: Optional[str] = Query(None, description="Campo para ordenar: name, city, created_at"),
    order_desc: bool = Query(False, description="Ordenar descendente"),
    db: Session = Depends(get_db)
):
    """
    Get all neighborhoods with optional search and pagination.
    
    Public endpoint - anyone can view all neighborhoods.
    """
    query = db.query(Neighborhood)
    
    # Filtro por estado activo
    if active is not None:
        query = query.filter(Neighborhood.active == active)
    
    # Búsqueda
    if search:
        search_filter = or_(
            Neighborhood.name.ilike(f"%{search}%"),
            Neighborhood.address.ilike(f"%{search}%"),
            Neighborhood.city.ilike(f"%{search}%")
        )
        query = query.filter(search_filter)
    
    # Ordenamiento
    if order_by:
        order_column = getattr(Neighborhood, order_by, None)
        if order_column is not None:
            query = query.order_by(desc(order_column) if order_desc else asc(order_column))
    else:
        query = query.order_by(asc(Neighborhood.name))
    
    # Paginación
    neighborhoods = query.offset(skip).limit(limit).all()
    return neighborhoods


@router.post("/", response_model=NeighborhoodResponse, status_code=status.HTTP_201_CREATED)
async def create_neighborhood(
    neighborhood_data: NeighborhoodCreate,
    db: Session = Depends(get_db)
):
    """
    Create a new neighborhood (tenant).
    
    This is typically done during initial setup.
    Anyone can create a neighborhood - no authentication required for MVP.
    In production, you might want to restrict this to super-admins.
    """
    # Check if neighborhood name already exists
    existing = db.query(Neighborhood).filter(Neighborhood.name == neighborhood_data.name).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Neighborhood name already exists"
        )
    
    new_neighborhood = Neighborhood(
        name=neighborhood_data.name,
        address=neighborhood_data.address,
        city=neighborhood_data.city,
        phone=neighborhood_data.phone
    )
    
    db.add(new_neighborhood)
    db.commit()
    db.refresh(new_neighborhood)
    
    return new_neighborhood


@router.get("/{neighborhood_id}", response_model=NeighborhoodResponse)
async def get_neighborhood(
    neighborhood_id: int,
    db: Session = Depends(get_db)
):
    """
    Get a specific neighborhood by ID.
    
    Public endpoint - anyone can view neighborhood information.
    """
    neighborhood = db.query(Neighborhood).filter(Neighborhood.id == neighborhood_id).first()
    if not neighborhood:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Neighborhood with id {neighborhood_id} not found"
        )
    return neighborhood


@router.put("/{neighborhood_id}", response_model=NeighborhoodResponse)
async def update_neighborhood(
    neighborhood_id: int,
    neighborhood_data: NeighborhoodUpdate,
    db: Session = Depends(get_db)
):
    """
    Update a neighborhood.
    
    Public endpoint for MVP - in production, restrict to super-admins.
    """
    neighborhood = db.query(Neighborhood).filter(Neighborhood.id == neighborhood_id).first()
    if not neighborhood:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Neighborhood with id {neighborhood_id} not found"
        )
    
    # Check if name is being changed and if it already exists
    if neighborhood_data.name and neighborhood_data.name != neighborhood.name:
        existing = db.query(Neighborhood).filter(Neighborhood.name == neighborhood_data.name).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Neighborhood name already exists"
            )
        neighborhood.name = neighborhood_data.name
    
    # Update other fields if provided
    if neighborhood_data.address is not None:
        neighborhood.address = neighborhood_data.address
    if neighborhood_data.city is not None:
        neighborhood.city = neighborhood_data.city
    if neighborhood_data.phone is not None:
        neighborhood.phone = neighborhood_data.phone
    if neighborhood_data.active is not None:
        neighborhood.active = neighborhood_data.active
    
    db.commit()
    db.refresh(neighborhood)
    
    return neighborhood


@router.delete("/{neighborhood_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_neighborhood(
    neighborhood_id: int,
    db: Session = Depends(get_db)
):
    """
    Soft-delete a neighborhood (marca como inactivo).
    
    Los datos no se eliminan físicamente, solo se marcan como inactivos.
    Public endpoint for MVP - in production, restrict to super-admins.
    """
    neighborhood = db.query(Neighborhood).filter(Neighborhood.id == neighborhood_id).first()
    if not neighborhood:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Neighborhood with id {neighborhood_id} not found"
        )
    
    # Soft delete: marcar como inactivo
    neighborhood.active = False
    db.commit()
    
    return None
