from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, case, and_
from datetime import datetime, timedelta
from typing import Optional

from app.database import get_db
from app.dependencies import get_current_user, get_current_admin
from app.models import User, Visit, Task, Property, Neighborhood, VisitStatus, TaskStatus

router = APIRouter(prefix="/stats", tags=["Statistics"])


@router.get("/overview")
async def get_overview_stats(
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """
    Resumen general de estadísticas del sistema.
    Solo accesible por ADMIN.
    """
    # Total de visitas por estado
    visits_by_status = db.query(
        Visit.status,
        func.count(Visit.id).label('count')
    ).group_by(Visit.status).all()
    
    # Total de tareas por estado
    tasks_by_status = db.query(
        Task.status,
        func.count(Task.id).label('count')
    ).group_by(Task.status).all()
    
    # Costo promedio de tareas
    avg_task_cost = db.query(
        func.avg(Task.cost)
    ).filter(Task.cost.isnot(None)).scalar() or 0
    
    # Total de propiedades activas
    total_properties = db.query(func.count(Property.id)).filter(
        Property.active == True
    ).scalar() or 0
    
    # Total de clientes activos
    total_clients = db.query(func.count(User.id)).filter(
        User.role == "CLIENT",
        User.active == True
    ).scalar() or 0
    
    # Total de trabajadores activos
    total_workers = db.query(func.count(User.id)).filter(
        User.role == "WORKER",
        User.active == True
    ).scalar() or 0
    
    return {
        "visits": {
            "by_status": [{"status": s, "count": c} for s, c in visits_by_status],
            "total": sum(c for _, c in visits_by_status)
        },
        "tasks": {
            "by_status": [{"status": s, "count": c} for s, c in tasks_by_status],
            "total": sum(c for _, c in tasks_by_status),
            "average_cost": float(avg_task_cost)
        },
        "properties": {
            "total_active": total_properties
        },
        "users": {
            "total_clients": total_clients,
            "total_workers": total_workers
        }
    }


@router.get("/workers")
async def get_worker_stats(
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
    limit: int = 10
):
    """
    Estadísticas de trabajadores:
    - Tiempo promedio de visitas
    - Total de visitas completadas
    - Total de tareas completadas
    - Ranking de eficiencia
    """
    workers = db.query(
        User.id,
        User.email,
        User.first_name,
        User.last_name,
        func.count(Visit.id).label('total_visits'),
        func.count(
            case((Visit.status == VisitStatus.COMPLETED, 1))
        ).label('completed_visits'),
        func.count(Task.id).label('total_tasks'),
        func.count(
            case((Task.status == TaskStatus.COMPLETED, 1))
        ).label('completed_tasks')
    ).join(
        Visit, User.id == Visit.worker_id, isouter=True
    ).join(
        Task, Visit.id == Task.visit_id, isouter=True
    ).filter(
        User.role == "WORKER",
        User.active == True
    ).group_by(
        User.id, User.email, User.first_name, User.last_name
    ).order_by(
        func.count(Visit.id).desc()
    ).limit(limit).all()
    
    result = []
    for w in workers:
        completion_rate = 0
        if w.total_visits > 0:
            completion_rate = (w.completed_visits / w.total_visits) * 100
        
        result.append({
            "worker_id": w.id,
            "email": w.email,
            "name": f"{w.first_name} {w.last_name}".strip() or w.email,
            "total_visits": w.total_visits or 0,
            "completed_visits": w.completed_visits or 0,
            "total_tasks": w.total_tasks or 0,
            "completed_tasks": w.completed_tasks or 0,
            "completion_rate": round(completion_rate, 2)
        })
    
    return result


@router.get("/clients")
async def get_client_stats(
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
    limit: int = 10
):
    """
    Estadísticas de clientes:
    - Cliente con más tareas solicitadas
    - Cliente con más visitas
    - Total de tareas por cliente
    """
    clients = db.query(
        User.id,
        User.email,
        User.first_name,
        User.last_name,
        func.count(Property.id.distinct()).label('total_properties'),
        func.count(Visit.id).label('total_visits'),
        func.count(Task.id).label('total_tasks'),
        func.count(
            case((Task.is_extra == True, 1))
        ).label('extra_tasks')
    ).join(
        Property, User.id == Property.owner_id, isouter=True
    ).join(
        Visit, Property.id == Visit.property_id, isouter=True
    ).join(
        Task, Visit.id == Task.visit_id, isouter=True
    ).filter(
        User.role == "CLIENT",
        User.active == True
    ).group_by(
        User.id, User.email, User.first_name, User.last_name
    ).order_by(
        func.count(Task.id).desc()
    ).limit(limit).all()
    
    result = []
    for c in clients:
        result.append({
            "client_id": c.id,
            "email": c.email,
            "name": f"{c.first_name} {c.last_name}".strip() or c.email,
            "total_properties": c.total_properties or 0,
            "total_visits": c.total_visits or 0,
            "total_tasks": c.total_tasks or 0,
            "extra_tasks": c.extra_tasks or 0
        })
    
    return result


@router.get("/tasks/costs")
async def get_task_cost_stats(
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """
    Estadísticas de costos de tareas:
    - Costo promedio general
    - Costo promedio por tipo (programada vs extra)
    - Costo total por estado
    """
    # Costo promedio general
    avg_cost = db.query(
        func.avg(Task.cost)
    ).filter(Task.cost.isnot(None)).scalar() or 0
    
    # Costo promedio por tipo
    avg_by_type = db.query(
        Task.is_extra,
        func.avg(Task.cost).label('avg_cost'),
        func.count(Task.id).label('count'),
        func.sum(Task.cost).label('total_cost')
    ).filter(
        Task.cost.isnot(None)
    ).group_by(Task.is_extra).all()
    
    # Costo total por estado
    total_by_status = db.query(
        Task.status,
        func.sum(Task.cost).label('total_cost'),
        func.count(Task.id).label('count')
    ).filter(
        Task.cost.isnot(None)
    ).group_by(Task.status).all()
    
    return {
        "average_cost": float(avg_cost),
        "by_type": [
            {
                "type": "extra" if t.is_extra else "scheduled",
                "average_cost": float(t.avg_cost or 0),
                "count": t.count,
                "total_cost": float(t.total_cost or 0)
            }
            for t in avg_by_type
        ],
        "by_status": [
            {
                "status": s.status.value,
                "total_cost": float(s.total_cost or 0),
                "count": s.count
            }
            for s in total_by_status
        ]
    }


@router.get("/neighborhoods")
async def get_neighborhood_stats(
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
    limit: int = 10
):
    """
    Estadísticas por barrio:
    - Total de propiedades
    - Total de visitas
    - Total de tareas
    """
    neighborhoods = db.query(
        Neighborhood.id,
        Neighborhood.name,
        func.count(Property.id.distinct()).label('total_properties'),
        func.count(Visit.id).label('total_visits'),
        func.count(Task.id).label('total_tasks')
    ).join(
        Property, Neighborhood.id == Property.neighborhood_id, isouter=True
    ).join(
        Visit, Property.id == Visit.property_id, isouter=True
    ).join(
        Task, Visit.id == Task.visit_id, isouter=True
    ).filter(
        Neighborhood.active == True
    ).group_by(
        Neighborhood.id, Neighborhood.name
    ).order_by(
        func.count(Visit.id).desc()
    ).limit(limit).all()
    
    result = []
    for n in neighborhoods:
        result.append({
            "neighborhood_id": n.id,
            "name": n.name,
            "total_properties": n.total_properties or 0,
            "total_visits": n.total_visits or 0,
            "total_tasks": n.total_tasks or 0
        })
    
    return result


@router.get("/recent-activity")
async def get_recent_activity(
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
    days: int = 7,
    limit: int = 20
):
    """
    Actividad reciente:
    - Visitas recientes
    - Tareas recientes
    - Últimos días de actividad
    """
    since_date = datetime.now() - timedelta(days=days)
    
    # Visitas recientes
    recent_visits = db.query(
        Visit.id,
        Visit.scheduled_date,
        Visit.status,
        Property.address,
        User.email.label('worker_email')
    ).join(
        Property, Visit.property_id == Property.id
    ).join(
        User, Visit.worker_id == User.id
    ).filter(
        Visit.created_at >= since_date
    ).order_by(
        Visit.created_at.desc()
    ).limit(limit).all()
    
    # Tareas recientes
    recent_tasks = db.query(
        Task.id,
        Task.description,
        Task.status,
        Task.is_extra,
        Task.created_at,
        Property.address
    ).join(
        Visit, Task.visit_id == Visit.id
    ).join(
        Property, Visit.property_id == Property.id
    ).filter(
        Task.created_at >= since_date
    ).order_by(
        Task.created_at.desc()
    ).limit(limit).all()
    
    return {
        "period_days": days,
        "visits": [
            {
                "id": v.id,
                "scheduled_date": v.scheduled_date.isoformat() if v.scheduled_date else None,
                "status": v.status.value,
                "property_address": v.address,
                "worker_email": v.worker_email
            }
            for v in recent_visits
        ],
        "tasks": [
            {
                "id": t.id,
                "description": t.description,
                "status": t.status.value,
                "is_extra": t.is_extra,
                "created_at": t.created_at.isoformat() if t.created_at else None,
                "property_address": t.address
            }
            for t in recent_tasks
        ]
    }
