"""
Seed script profesional para Visiter.
Barrios reales de Canning y datos verosímiles.

PREREQUISITO: uv run alembic upgrade head
EJECUCIÓN: uv run python seed.py
"""
import os
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from app.database import SessionLocal, engine, Base, settings
from app.models import (
    User, Neighborhood, UserRole, Permission, PermissionModule,
    Property, Visit, VisitStatus, Task, ExtraStatus
)
from app.dependencies import get_password_hash

def seed_db():
    db = SessionLocal()
    
    try:
        # Verificar si ya hay datos
        existing_neighborhood = db.query(Neighborhood).first()
        if existing_neighborhood:
            print("⚠️  La BD ya tiene datos. Seed omitido.")
            print("💡 Para resetear: docker rm -f visiter-db && docker volume rm visiter-db-data")
            return

        print("🌱 Iniciando Seed de Visiter con datos de Canning...")

        # ==================== BARRIOS (CANNING/ST. THOMAS) ====================
        print("\n📍 Creando barrios reales...")
        
        st_thomas = Neighborhood(
            name="St. Thomas Este",
            address="Ruta 58 Km 6.5",
            city="Canning",
            phone="+54 11 5263-1200"
        )
        terralagos = Neighborhood(
            name="Terralagos",
            address="Ruta 52 Km 4.5",
            city="Canning",
            phone="+54 11 4389-2210"
        )
        fincas = Neighborhood(
            name="Fincas de San Vicente",
            address="Ruta 58 Km 25",
            city="San Vicente",
            phone="+54 2225 48-1100"
        )
        
        db.add_all([st_thomas, terralagos, fincas])
        db.commit()
        db.refresh(st_thomas)
        db.refresh(terralagos)
        db.refresh(fincas)

        # ==================== USUARIOS ====================
        print("\n👥 Creando usuarios profesionales...")
        
        # Admin Central (Canopia)
        admin_canopia = User(
            email="gerencia@canopia.com.ar",
            first_name="Carla",
            last_name="Canopia",
            hashed_password=get_password_hash("admin123"),
            role=UserRole.ADMIN,
            neighborhood_id=st_thomas.id,
            must_change_password=False
        )

        # Trabajadores sin barrio asignado (solo tienen tareas asignadas)
        worker_elias = User(
            email="elias.mantenimiento@gmail.com",
            first_name="Elías",
            last_name="Rodríguez",
            hashed_password=get_password_hash("worker123"),
            role=UserRole.WORKER,
            neighborhood_id=None,  # Workers no tienen barrio, solo tareas
            must_change_password=True
        )
        worker_marcos = User(
            email="marcos.villalba@gmail.com",
            first_name="Marcos",
            last_name="Villalba",
            hashed_password=get_password_hash("worker123"),
            role=UserRole.WORKER,
            neighborhood_id=None,  # Workers no tienen barrio, solo tareas
            must_change_password=True
        )

        # Clientes con Nombres Reales
        client_gonzalez = User(
            email="m.gonzalez@stthomas.com.ar",
            first_name="Mariano",
            last_name="González",
            hashed_password=get_password_hash("client123"),
            role=UserRole.CLIENT,
            neighborhood_id=st_thomas.id,
            must_change_password=True
        )
        client_paz = User(
            email="silvina_paz@hotmail.com",
            first_name="Silvina",
            last_name="Paz",
            hashed_password=get_password_hash("client123"),
            role=UserRole.CLIENT,
            neighborhood_id=terralagos.id,
            must_change_password=True
        )

        db.add_all([admin_canopia, worker_elias, worker_marcos, client_gonzalez, client_paz])
        db.commit()

        # ==================== PERMISOS (RBAC) ====================
        print("\n🔐 Configurando permisos por barrio...")
        
        modules = [
            PermissionModule.NEIGHBORHOODS,
            PermissionModule.USERS,
            PermissionModule.PROPERTIES,
            PermissionModule.VISITS,
            PermissionModule.TASKS,
            PermissionModule.PERMISSIONS
        ]
        
        for neighborhood in [st_thomas, terralagos, fincas]:
            # ADMIN - Full access
            for mod in modules:
                db.add(Permission(
                    role=UserRole.ADMIN,
                    module=mod,
                    can_read=True,
                    can_create=True,
                    can_update=True,
                    can_delete=True,
                    neighborhood_id=neighborhood.id
                ))
            
            # WORKER - Read/Update visits and tasks, Read properties
            for mod in [PermissionModule.VISITS, PermissionModule.TASKS]:
                db.add(Permission(
                    role=UserRole.WORKER,
                    module=mod,
                    can_read=True,
                    can_create=False,
                    can_update=True,
                    can_delete=False,
                    neighborhood_id=neighborhood.id
                ))
            # WORKER - Read-only PROPERTIES (para ver contexto de visitas)
            db.add(Permission(
                role=UserRole.WORKER,
                module=PermissionModule.PROPERTIES,
                can_read=True,
                can_create=False,
                can_update=False,
                can_delete=False,
                neighborhood_id=neighborhood.id
            ))
            
            # CLIENT - Read visits/tasks, can create extra tasks
            for mod in [PermissionModule.VISITS, PermissionModule.TASKS]:
                db.add(Permission(
                    role=UserRole.CLIENT,
                    module=mod,
                    can_read=True,
                    can_create=(mod == PermissionModule.TASKS),
                    can_update=False,
                    can_delete=False,
                    neighborhood_id=neighborhood.id
                ))
        
        db.commit()

        # ==================== PROPIEDADES ====================
        print("\n🏠 Registrando lotes...")
        
        prop_gonzalez = Property(
            lot_number=452,
            block_number="Norte",
            address="Calle de los Ombúes 452",
            owner_id=client_gonzalez.id,
            neighborhood_id=st_thomas.id
        )
        prop_paz = Property(
            lot_number=12,
            block_number="Lago",
            address="Av. del Parque 12",
            owner_id=client_paz.id,
            neighborhood_id=terralagos.id
        )
        
        db.add_all([prop_gonzalez, prop_paz])
        db.commit()

        # ==================== VISITAS Y TAREAS ====================
        print("\n📅 Creando agenda de trabajo...")
        
        today = datetime.now()
        
        visit1 = Visit(
            property_id=prop_gonzalez.id,
            scheduled_date=today + timedelta(days=1),
            status=VisitStatus.PLANNED
        )
        db.add(visit1)
        db.commit()
        db.refresh(visit1)

        db.add_all([
            Task(
                visit_id=visit1.id,
                worker_id=worker_elias.id,
                description="Poda de Palmeras Pindó",
                is_extra=False
            ),
            Task(
                visit_id=visit1.id,
                worker_id=worker_elias.id,
                description="Control de hormigas en grama bahiana",
                is_extra=False
            ),
            Task(
                visit_id=visit1.id,
                worker_id=worker_elias.id,
                description="Instalación de luces LED (extra)",
                is_extra=True,
                extra_status=ExtraStatus.PENDING
            )
        ])
        db.commit()

        print("\n" + "="*60)
        print("🎉 SEED PROFESIONAL COMPLETADO")
        print("="*60)
        print(f"📍 Admin: gerencia@canopia.com.ar / admin123")
        print(f"📍 Worker: elias.mantenimiento@gmail.com / worker123")
        print(f"📍 Cliente: m.gonzalez@stthomas.com.ar / client123")
        print("\n💡 Tip: El trabajador ya tiene una visita cargada en St. Thomas para mañana.")
        print("="*60)
        
    except Exception as e:
        db.rollback()
        print(f"\n❌ Error durante el seed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_db()
