from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional

from app.database import get_db
from app.models import Task, Visit, Property, User, ExtraStatus, TaskStatus, UserRole, PermissionModule
from app.schemas import TaskCreate, TaskExtraCreate, TaskResponse, TaskUpdate
from app.dependencies import (
    get_current_user, 
    verify_same_neighborhood, 
    require_permission,
    filter_tasks_by_role,
    verify_task_access,
    verify_visit_access
)

router = APIRouter(prefix="/tasks", tags=["Tasks"])

@router.get("/", response_model=List[TaskResponse])
async def list_all_tasks(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.TASKS, "read"))
):
    """
    List all tasks based on user role.
    
    - ADMIN: See all tasks
    - WORKER: Only see tasks from their assigned visits
    - CLIENT: Only see tasks from visits to their properties
    
    Requires: permission to READ in module TASKS.
    """
    query = db.query(Task).join(Visit).join(Property).options(
        joinedload(Task.visit)
            .joinedload(Visit.property)
            .joinedload(Property.neighborhood),
        joinedload(Task.worker)
    )
    
    # Apply role-based filtering
    query = filter_tasks_by_role(query, current_user)
    
    tasks = query.offset(skip).limit(limit).all()
    return tasks


@router.post("/", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_task(
    task_data: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.TASKS, "create"))
):
    """
    Create a regular task for a visit.
    Requires: permission to CREATE in module TASKS.
    """
    # Verify visit exists
    visit = db.query(Visit).filter(Visit.id == task_data.visit_id).first()
    if not visit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Visit with id {task_data.visit_id} not found"
        )
    
    # Verify neighborhood through property
    property_obj = db.query(Property).filter(Property.id == visit.property_id).first()
    verify_same_neighborhood(current_user, property_obj.neighborhood_id)
    
    # Verify worker exists and is a WORKER in the same neighborhood
    worker = db.query(User).filter(User.id == task_data.worker_id).first()
    if not worker:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Worker with id {task_data.worker_id} not found"
        )
    
    if worker.role != UserRole.WORKER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"User {task_data.worker_id} is not a worker"
        )
    
    # Workers son globales, pueden trabajar en cualquier barrio
    # No verificar neighborhood_id del worker
    
    # Create the task
    new_task = Task(
        visit_id=task_data.visit_id,
        worker_id=task_data.worker_id,
        description=task_data.description,
        is_extra=False,
        status=TaskStatus.DRAFT,  # 🆕 Comienza en borrador
        extra_status=None
    )
    
    db.add(new_task)
    db.commit()
    db.refresh(new_task)
    
    return new_task

@router.post("/extra", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_extra_task(
    task_data: TaskExtraCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create an extra task request for a visit.
    Only CLIENTs can request additional work for their own properties.
    The extra task will have status PENDING until approved/rejected by ADMIN.
    """
    # Verify CLIENT role
    if current_user.role != UserRole.CLIENT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only clients can request extra tasks"
        )

    # Verify visit exists
    visit = db.query(Visit).filter(Visit.id == task_data.visit_id).first()
    if not visit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Visit with id {task_data.visit_id} not found"
        )
    
    # Verify the visit is for a property owned by the client
    property_obj = db.query(Property).filter(Property.id == visit.property_id).first()
    if property_obj.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only request extra tasks for your own properties"
        )
    
    verify_same_neighborhood(current_user, property_obj.neighborhood_id)
    
    # Verify worker exists and is a WORKER in the same neighborhood
    worker = db.query(User).filter(User.id == task_data.worker_id).first()
    if not worker:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Worker with id {task_data.worker_id} not found"
        )
    
    if worker.role != UserRole.WORKER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"User {task_data.worker_id} is not a worker"
        )
    
    # Workers son globales, pueden trabajar en cualquier barrio
    # No verificar neighborhood_id del worker
    
    # Create the extra task with PENDING status
    new_task = Task(
        visit_id=task_data.visit_id,
        worker_id=task_data.worker_id,
        description=task_data.description,
        is_extra=True,
        status=TaskStatus.PENDING,  # 🆕 Pendiente aprobación
        extra_status=ExtraStatus.PENDING,  # Mantener por compatibilidad
        photo_url=task_data.photo_url
    )
    
    db.add(new_task)
    db.commit()
    db.refresh(new_task)
    
    return new_task

@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.TASKS, "read"))
):
    """
    Get a specific task by ID.
    
    - ADMIN: Can access any task
    - WORKER: Only tasks from their assigned visits
    - CLIENT: Only tasks from visits to their properties
    
    Requires: permission to READ in module TASKS.
    """
    task = db.query(Task).options(
        joinedload(Task.visit).joinedload(Visit.property)
    ).filter(Task.id == task_id).first()
    
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task with id {task_id} not found"
        )
    
    # Verify user has access to this task
    verify_task_access(task, current_user)
    
    return task

@router.get("/visit/{visit_id}", response_model=List[TaskResponse])
async def list_tasks_by_visit(
    visit_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.TASKS, "read"))
):
    """
    List all tasks for a specific visit.
    Requires: permission to READ in module TASKS.
    """
    # Verify visit exists
    visit = db.query(Visit).filter(Visit.id == visit_id).first()
    if not visit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Visit with id {visit_id} not found"
        )
    
    # Verify neighborhood
    property_obj = db.query(Property).filter(Property.id == visit.property_id).first()
    verify_same_neighborhood(current_user, property_obj.neighborhood_id)
    
    tasks = db.query(Task).filter(Task.visit_id == visit_id).all()
    return tasks

@router.patch("/{task_id}", response_model=TaskResponse)
async def update_task(
    task_id: int,
    task_update: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.TASKS, "update"))
):
    """
    Update a task.
    Requires: permission to UPDATE in module TASKS.
    """
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task with id {task_id} not found"
        )
    
    # Verify neighborhood
    visit = db.query(Visit).filter(Visit.id == task.visit_id).first()
    property_obj = db.query(Property).filter(Property.id == visit.property_id).first()
    verify_same_neighborhood(current_user, property_obj.neighborhood_id)
    
    # Role-based permissions logic
    if current_user.role == UserRole.WORKER:
        # Workers can only update their own tasks
        if task.worker_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Workers can only update their own assigned tasks"
            )
        if task_update.extra_status is not None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Workers cannot approve/reject extra tasks"
            )
    elif current_user.role == UserRole.CLIENT:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Clients cannot update tasks directly"
        )
    
    # Update fields
    if task_update.description is not None:
        task.description = task_update.description
    if task_update.worker_id is not None:
        # Verify new worker if changing assignment
        worker = db.query(User).filter(User.id == task_update.worker_id).first()
        if not worker or worker.role != UserRole.WORKER:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid worker ID"
            )
        # Workers son globales, pueden trabajar en cualquier barrio
        task.worker_id = task_update.worker_id
    if task_update.status is not None:
        task.status = task_update.status
    if task_update.cost is not None:
        task.cost = task_update.cost
    if task_update.extra_status is not None:
        if not task.is_extra:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot set extra_status on regular tasks"
            )
        task.extra_status = task_update.extra_status
    if task_update.photo_url is not None:
        task.photo_url = task_update.photo_url
    
    db.commit()
    db.refresh(task)
    
    return task

@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.TASKS, "delete"))
):
    """
    Delete a task.
    Requires: permission to DELETE in module TASKS.
    """
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task with id {task_id} not found"
        )
    
    # Verify neighborhood
    visit = db.query(Visit).filter(Visit.id == task.visit_id).first()
    property_obj = db.query(Property).filter(Property.id == visit.property_id).first()
    verify_same_neighborhood(current_user, property_obj.neighborhood_id)
    
    db.delete(task)
    db.commit()


# 🆕 NUEVOS ENDPOINTS PARA GESTIÓN DE TAREAS


@router.put("/{task_id}/approve", response_model=TaskResponse)
async def approve_task(
    task_id: int,
    cost: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.TASKS, "update"))
):
    """
    Aprobar una tarea (cambiar de DRAFT o PENDING a APPROVED).
    Solo ADMIN puede aprobar tareas.
    Opcionalmente puede asignar un costo.
    """
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task with id {task_id} not found"
        )
    
    # Verificar vecindario
    visit = db.query(Visit).filter(Visit.id == task.visit_id).first()
    property_obj = db.query(Property).filter(Property.id == visit.property_id).first()
    verify_same_neighborhood(current_user, property_obj.neighborhood_id)
    
    # Validar que esté en estado aprobable
    if task.status not in [TaskStatus.DRAFT, TaskStatus.PENDING]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot approve task in status {task.status}. Must be DRAFT or PENDING."
        )
    
    # Aprobar
    task.status = TaskStatus.APPROVED
    task.extra_status = ExtraStatus.APPROVED if task.is_extra else None
    
    # Asignar costo si se provee
    if cost is not None:
        task.cost = cost
    
    db.commit()
    db.refresh(task)
    
    return task


@router.put("/{task_id}/reject", response_model=TaskResponse)
async def reject_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.TASKS, "update"))
):
    """
    Rechazar una tarea (cambiar a REJECTED).
    Solo ADMIN puede rechazar tareas.
    """
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task with id {task_id} not found"
        )
    
    # Verificar vecindario
    visit = db.query(Visit).filter(Visit.id == task.visit_id).first()
    property_obj = db.query(Property).filter(Property.id == visit.property_id).first()
    verify_same_neighborhood(current_user, property_obj.neighborhood_id)
    
    # Validar que esté en estado rechazable
    if task.status in [TaskStatus.APPROVED, TaskStatus.COMPLETED]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot reject task in status {task.status}"
        )
    
    # Rechazar
    task.status = TaskStatus.REJECTED
    task.extra_status = ExtraStatus.REJECTED if task.is_extra else None
    
    db.commit()
    db.refresh(task)
    
    return task


@router.put("/{task_id}/complete", response_model=TaskResponse)
async def complete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.TASKS, "update"))
):
    """
    Marcar tarea como completada.
    WORKER puede marcar como completada sus tareas aprobadas.
    """
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task with id {task_id} not found"
        )
    
    # Verificar vecindario
    visit = db.query(Visit).filter(Visit.id == task.visit_id).first()
    property_obj = db.query(Property).filter(Property.id == visit.property_id).first()
    verify_same_neighborhood(current_user, property_obj.neighborhood_id)
    
    # Validar que esté aprobada
    if task.status != TaskStatus.APPROVED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot complete task in status {task.status}. Must be APPROVED first."
        )
    
    # Si es WORKER, verificar que sea su tarea
    if current_user.role == UserRole.WORKER and task.worker_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only complete your own assigned tasks"
        )
    
    # Completar
    task.status = TaskStatus.COMPLETED
    
    db.commit()
    db.refresh(task)
    
    return task


@router.get("/pending", response_model=List[TaskResponse])
async def list_pending_tasks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    _: bool = Depends(require_permission(PermissionModule.TASKS, "read"))
):
    """
    Listar todas las tareas pendientes de aprobación (DRAFT o PENDING).
    Solo ADMIN puede ver esta lista.
    """
    # ADMIN puede ver tareas pendientes de todos los barrios
    if current_user.role == UserRole.ADMIN:
        tasks = db.query(Task).join(Visit).join(Property).filter(
            Task.status.in_([TaskStatus.DRAFT, TaskStatus.PENDING])
        ).all()
    else:
        # Otros roles ven solo de su barrio
        tasks = db.query(Task).join(Visit).join(Property).filter(
            Property.neighborhood_id == current_user.neighborhood_id,
            Task.status.in_([TaskStatus.DRAFT, TaskStatus.PENDING])
        ).all()
    
    return tasks
    
    return None