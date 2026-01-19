from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List

from app.database import get_db
from app.models import Visit, User, Property, UserRole, VisitStatus, PermissionModule
from app.schemas import VisitCreate, VisitResponse, VisitDetailResponse, VisitUpdate
from app.dependencies import get_current_user, verify_same_neighborhood, require_permission


router = APIRouter(prefix="/visits", tags=["Visits"])


@router.post("/", response_model=VisitResponse, status_code=status.HTTP_201_CREATED)
async def create_visit(
    visit_data: VisitCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.VISITS, "create"))
):
    """
    Create a new visit.
    
    Requires: permission to CREATE in module VISITS (typically ADMIN role).
    The worker and property must belong to the same neighborhood as the user.
    """
    # Verify property exists
    property_obj = db.query(Property).filter(Property.id == visit_data.property_id).first()
    if not property_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Property with id {visit_data.property_id} not found"
        )
    
    # ADMIN puede crear visitas en cualquier barrio, otros roles verifican neighborhood
    if current_user.role != UserRole.ADMIN:
        verify_same_neighborhood(current_user, property_obj.neighborhood_id)
    
    # Verify worker exists and is a WORKER role in the same neighborhood
    worker = db.query(User).filter(User.id == visit_data.worker_id).first()
    if not worker:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Worker with id {visit_data.worker_id} not found"
        )
    
    if worker.role != UserRole.WORKER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"User {visit_data.worker_id} is not a worker"
        )
    
    # ADMIN puede asignar workers de cualquier barrio
    if current_user.role != UserRole.ADMIN:
        verify_same_neighborhood(current_user, worker.neighborhood_id)
    
    # Create the visit
    new_visit = Visit(
        property_id=visit_data.property_id,
        worker_id=visit_data.worker_id,
        scheduled_date=visit_data.scheduled_date,
        status=VisitStatus.PLANNED
    )
    
    db.add(new_visit)
    db.commit()
    db.refresh(new_visit)
    
    return new_visit


@router.get("/{visit_id}", response_model=VisitDetailResponse)
async def get_visit(
    visit_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.VISITS, "read"))
):
    """
    Get a specific visit by ID with all its tasks.
    
    Requires: permission to READ in module VISITS.
    Users can only access visits from their neighborhood.
    """
    visit = db.query(Visit).options(
        joinedload(Visit.property),
        joinedload(Visit.worker)
    ).filter(Visit.id == visit_id).first()
    if not visit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Visit with id {visit_id} not found"
        )
    
    # Verify the visit's property neighborhood
    property_obj = db.query(Property).filter(Property.id == visit.property_id).first()
    # ADMIN puede ver visitas de cualquier barrio
    if current_user.role != UserRole.ADMIN:
        verify_same_neighborhood(current_user, property_obj.neighborhood_id)
    
    return visit


@router.get("/", response_model=List[VisitResponse])
async def list_visits(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.VISITS, "read"))
):
    """
    List all visits for the current user's neighborhood.
    
    Requires: permission to READ in module VISITS.
    Admins see all visits, workers see their assigned visits, clients see visits to their properties.
    """
    query = db.query(Visit).join(Property).options(
        joinedload(Visit.property),
        joinedload(Visit.worker)
    )
    
    # Filter by neighborhood for tenant isolation (except ADMIN)
    if current_user.role != UserRole.ADMIN:
        query = query.filter(Property.neighborhood_id == current_user.neighborhood_id)
    
    # Additional filters based on role
    if current_user.role == UserRole.WORKER:
        # Workers only see visits assigned to them
        query = query.filter(Visit.worker_id == current_user.id)
    elif current_user.role == UserRole.CLIENT:
        # Clients only see visits to their properties
        query = query.filter(Property.owner_id == current_user.id)
    
    visits = query.offset(skip).limit(limit).all()
    return visits


@router.patch("/{visit_id}", response_model=VisitResponse)
async def update_visit(
    visit_id: int,
    visit_update: VisitUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.VISITS, "update"))
):
    """
    Update a visit.
    
    Requires: permission to UPDATE in module VISITS.
    - ADMIN can update any field
    - WORKER can only update status of their assigned visits
    """
    visit = db.query(Visit).options(
        joinedload(Visit.property),
        joinedload(Visit.worker)
    ).filter(Visit.id == visit_id).first()
    if not visit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Visit with id {visit_id} not found"
        )
    
    # Verify neighborhood (except for ADMIN)
    property_obj = db.query(Property).filter(Property.id == visit.property_id).first()
    if current_user.role != UserRole.ADMIN:
        verify_same_neighborhood(current_user, property_obj.neighborhood_id)
    
    # Role-based update permissions
    if current_user.role == UserRole.WORKER:
        # Workers can only update their own visits and only the status
        if visit.worker_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Workers can only update their assigned visits"
            )
        if visit_update.scheduled_date is not None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Workers cannot change scheduled date"
            )
    
    # Update fields
    if visit_update.scheduled_date is not None:
        visit.scheduled_date = visit_update.scheduled_date
    if visit_update.status is not None:
        visit.status = visit_update.status
    
    db.commit()
    db.refresh(visit)
    
    return visit


@router.delete("/{visit_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_visit(
    visit_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.VISITS, "delete"))
):
    """
    Delete a visit.
    
    Requires: permission to DELETE in module VISITS (typically ADMIN only).
    """
    visit = db.query(Visit).filter(Visit.id == visit_id).first()
    if not visit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Visit with id {visit_id} not found"
        )
    
    # Verify neighborhood (except for ADMIN)
    property_obj = db.query(Property).filter(Property.id == visit.property_id).first()
    if current_user.role != UserRole.ADMIN:
        verify_same_neighborhood(current_user, property_obj.neighborhood_id)
    
    db.delete(visit)
    db.commit()
    
    return None
