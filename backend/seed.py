"""
Seed script para poblar la base de datos con datos de prueba.

Ejecutar: uv run python seed.py

Variables de entorno (en archivo .env):
- RESET_DB=true  → Borra y recrea todas las tablas
- SEED_DB=true   → Carga datos de prueba (default: true)
- SEED_DB=false  → Solo crea tablas vacías, sin datos

Ejemplos:
- RESET_DB=true uv run python seed.py          → Resetea y carga datos
- RESET_DB=true SEED_DB=false uv run python seed.py  → Solo resetea tablas (vacías)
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
    """Carga datos iniciales en la base de datos.
    
    Esta función es llamada automáticamente por main.py cuando RESET_DB=true,
    o puede ejecutarse manualmente con: uv run seed.py
    """
    # Verificar si se está llamando desde línea de comando
    is_manual_run = __name__ == "__main__"
    
    if is_manual_run:
        # Ejecución manual: verificar RESET_DB
        reset_db_env = os.getenv("RESET_DB")
        reset_db = (reset_db_env or str(settings.RESET_DB)).lower() == "true"
        
        print(f"\n🔍 Ejecución manual - RESET_DB={reset_db}")
        
        if reset_db:
            print("\n" + "="*60)
            print("♻️  Reseteando base de datos...")
            print("="*60)
            Base.metadata.drop_all(bind=engine)
            print("✅ Tablas borradas.")
            Base.metadata.create_all(bind=engine)
            print("✅ Tablas recreadas.\n")
        else:
            print("⚠️  RESET_DB=false. No se resetearán las tablas.")
            print("💡 Para resetear: RESET_DB=true uv run seed.py")
            return
    
    db = SessionLocal()
    
    try:
        # Verificar si ya hay datos
        existing_neighborhood = db.query(Neighborhood).first()
        if existing_neighborhood and not is_manual_run:
            print("⚠️  La BD ya tiene datos. Seed omitido.")
            return

        print("🌱 Cargando datos iniciales...")

        # ==================== BARRIOS ====================
        print("\n📍 Creando barrios...")
        
        canopia = Neighborhood(
            name="Canopia Central",
            address="Av. Libertador 1500",
            city="Buenos Aires",
            phone="+54 11 4567-8900"
        )
        print(f"   🔍 Canopia - name: {canopia.name}, address: {canopia.address}, city: {canopia.city}, phone: {canopia.phone}")
        
        riviera = Neighborhood(
            name="Riviera del Norte",
            address="Ruta 9 Km 42",
            city="Pilar",
            phone="+54 11 4321-0987"
        )
        print(f"   🔍 Riviera - name: {riviera.name}, address: {riviera.address}, city: {riviera.city}, phone: {riviera.phone}")
        
        db.add_all([canopia, riviera])
        db.commit()
        db.refresh(canopia)
        db.refresh(riviera)
        
        print(f"   ✅ Barrio #{canopia.id}: {canopia.name} - {canopia.address} - {canopia.city} - {canopia.phone}")
        print(f"   ✅ Barrio #{riviera.id}: {riviera.name} - {riviera.address} - {riviera.city} - {riviera.phone}")

        # ==================== USUARIOS ====================
        print("\n👥 Creando usuarios...")
        
        # Admins
        admin_canopia = User(
            email="admin@canopia.com",
            first_name="Admin",
            last_name="Canopia",
            hashed_password=get_password_hash("admin123"),
            role=UserRole.ADMIN,
            neighborhood_id=canopia.id,
            must_change_password=False  # Admin inicial no requiere cambio
        )
        admin_riviera = User(
            email="admin@riviera.com",
            first_name="Admin",
            last_name="Riviera",
            hashed_password=get_password_hash("admin123"),
            role=UserRole.ADMIN,
            neighborhood_id=riviera.id,
            must_change_password=False
        )
        
        # Workers de Canopia
        worker1_canopia = User(
            email="juan.perez@canopia.com",
            first_name="Juan",
            last_name="Pérez",
            hashed_password=get_password_hash("worker123"),
            role=UserRole.WORKER,
            neighborhood_id=canopia.id,
            must_change_password=True
        )
        worker2_canopia = User(
            email="maria.gomez@canopia.com",
            first_name="María",
            last_name="Gómez",
            hashed_password=get_password_hash("worker123"),
            role=UserRole.WORKER,
            neighborhood_id=canopia.id,
            must_change_password=True
        )
        
        # Worker de Riviera
        worker1_riviera = User(
            email="carlos.lopez@riviera.com",
            first_name="Carlos",
            last_name="López",
            hashed_password=get_password_hash("worker123"),
            role=UserRole.WORKER,
            neighborhood_id=riviera.id,
            must_change_password=True
        )
        
        # Clientes de Canopia
        client1_canopia = User(
            email="cliente1@canopia.com",
            first_name="Ana",
            last_name="Martinez",
            hashed_password=get_password_hash("client123"),
            role=UserRole.CLIENT,
            neighborhood_id=canopia.id,
            must_change_password=True
        )
        client2_canopia = User(
            email="cliente2@canopia.com",
            first_name="Roberto",
            last_name="Silva",
            hashed_password=get_password_hash("client123"),
            role=UserRole.CLIENT,
            neighborhood_id=canopia.id,
            must_change_password=True
        )
        
        # Clientes de Riviera
        client1_riviera = User(
            email="cliente1@riviera.com",
            first_name="Laura",
            last_name="Fernández",
            hashed_password=get_password_hash("client123"),
            role=UserRole.CLIENT,
            neighborhood_id=riviera.id,
            must_change_password=True
        )
        
        db.add_all([
            admin_canopia, admin_riviera,
            worker1_canopia, worker2_canopia, worker1_riviera,
            client1_canopia, client2_canopia, client1_riviera
        ])
        db.commit()
        
        print(f"   ✅ Admin Canopia: admin@canopia.com / admin123")
        print(f"   ✅ Admin Riviera: admin@riviera.com / admin123")
        print(f"   ✅ Workers (x3): juan.perez@canopia.com, maria.gomez@canopia.com, carlos.lopez@riviera.com / worker123")
        print(f"   ✅ Clientes (x3): cliente1@canopia.com, cliente2@canopia.com, cliente1@riviera.com / client123")

        # ==================== PERMISOS ====================
        print("\n🔐 Creando permisos...")
        
        modules = [
            PermissionModule.NEIGHBORHOODS,
            PermissionModule.USERS,
            PermissionModule.PROPERTIES,
            PermissionModule.VISITS,
            PermissionModule.TASKS,
            PermissionModule.PERMISSIONS
        ]
        
        # Permisos para cada barrio
        for neighborhood in [canopia, riviera]:
            # ADMIN - Acceso total
            for mod in modules:
                perm = Permission(
                    role=UserRole.ADMIN,
                    module=mod,
                    can_read=True,
                    can_create=True,
                    can_update=True,
                    can_delete=True,
                    neighborhood_id=neighborhood.id
                )
                db.add(perm)
            
            # WORKER - Puede ver y editar visitas/tareas
            worker_permissions = [
                (PermissionModule.VISITS, True, False, True, False),  # read, update
                (PermissionModule.TASKS, True, True, True, False),    # read, create, update
                (PermissionModule.PROPERTIES, True, False, False, False),  # solo read
            ]
            for mod, can_read, can_create, can_update, can_delete in worker_permissions:
                perm = Permission(
                    role=UserRole.WORKER,
                    module=mod,
                    can_read=can_read,
                    can_create=can_create,
                    can_update=can_update,
                    can_delete=can_delete,
                    neighborhood_id=neighborhood.id
                )
                db.add(perm)
            
            # CLIENT - Solo lectura de sus propias cosas
            client_permissions = [
                (PermissionModule.VISITS, True, False, False, False),
                (PermissionModule.TASKS, True, True, False, False),  # puede crear tareas extra
                (PermissionModule.PROPERTIES, True, False, False, False),
            ]
            for mod, can_read, can_create, can_update, can_delete in client_permissions:
                perm = Permission(
                    role=UserRole.CLIENT,
                    module=mod,
                    can_read=can_read,
                    can_create=can_create,
                    can_update=can_update,
                    can_delete=can_delete,
                    neighborhood_id=neighborhood.id
                )
                db.add(perm)
        
        db.commit()
        print(f"   ✅ Permisos creados para ADMIN, WORKER, CLIENT en {canopia.name}")
        print(f"   ✅ Permisos creados para ADMIN, WORKER, CLIENT en {riviera.name}")

        # ==================== PROPIEDADES ====================
        print("\n🏠 Creando propiedades...")
        
        # Propiedades Canopia
        prop1_canopia = Property(
            lot_number=1,
            block_number="A",
            address="Av. Principal 123",
            owner_id=client1_canopia.id,
            neighborhood_id=canopia.id
        )
        prop2_canopia = Property(
            lot_number=2,
            block_number="A",
            address="Av. Principal 125",
            owner_id=client2_canopia.id,
            neighborhood_id=canopia.id
        )
        prop3_canopia = Property(
            lot_number=15,
            block_number="B",
            address="Calle Secundaria 456",
            owner_id=client1_canopia.id,
            neighborhood_id=canopia.id
        )
        
        # Propiedades Riviera
        prop1_riviera = Property(
            lot_number=1,
            block_number="A",
            address="Boulevard Norte 100",
            owner_id=client1_riviera.id,
            neighborhood_id=riviera.id
        )
        
        db.add_all([prop1_canopia, prop2_canopia, prop3_canopia, prop1_riviera])
        db.commit()
        
        print(f"   ✅ 3 propiedades en {canopia.name}")
        print(f"   ✅ 1 propiedad en {riviera.name}")

        # ==================== VISITAS ====================
        print("\n📅 Creando visitas...")
        
        today = datetime.now()
        
        # Visitas Canopia
        visit1 = Visit(
            property_id=prop1_canopia.id,
            worker_id=worker1_canopia.id,
            scheduled_date=today + timedelta(days=1),
            status=VisitStatus.PLANNED
        )
        visit2 = Visit(
            property_id=prop2_canopia.id,
            worker_id=worker2_canopia.id,
            scheduled_date=today - timedelta(days=2),
            status=VisitStatus.COMPLETED
        )
        visit3 = Visit(
            property_id=prop3_canopia.id,
            worker_id=worker1_canopia.id,
            scheduled_date=today,
            status=VisitStatus.IN_PROGRESS
        )
        
        # Visitas Riviera
        visit4 = Visit(
            property_id=prop1_riviera.id,
            worker_id=worker1_riviera.id,
            scheduled_date=today + timedelta(days=3),
            status=VisitStatus.PLANNED
        )
        
        db.add_all([visit1, visit2, visit3, visit4])
        db.commit()
        db.refresh(visit1)
        db.refresh(visit2)
        db.refresh(visit3)
        db.refresh(visit4)
        
        print(f"   ✅ 3 visitas en {canopia.name}")
        print(f"   ✅ 1 visita en {riviera.name}")

        # ==================== TAREAS ====================
        print("\n✅ Creando tareas...")
        
        # Tareas de visita completada
        task1 = Task(
            visit_id=visit2.id,
            description="Pintura de fachada",
            is_extra=False
        )
        task2 = Task(
            visit_id=visit2.id,
            description="Reparación de techo",
            is_extra=False
        )
        
        # Tarea extra solicitada por cliente (pendiente aprobación)
        task3 = Task(
            visit_id=visit1.id,
            description="Instalación de alarma (extra)",
            is_extra=True,
            extra_status=ExtraStatus.PENDING
        )
        
        # Tarea en progreso
        task4 = Task(
            visit_id=visit3.id,
            description="Jardinería general",
            is_extra=False
        )
        
        # Tarea Riviera
        task5 = Task(
            visit_id=visit4.id,
            description="Inspección de seguridad",
            is_extra=False
        )
        
        db.add_all([task1, task2, task3, task4, task5])
        db.commit()
        
        print(f"   ✅ 4 tareas en {canopia.name} (1 extra pendiente)")
        print(f"   ✅ 1 tarea en {riviera.name}")

        # ==================== RESUMEN ====================
        print("\n" + "="*60)
        print("🎉 SEED COMPLETADO EXITOSAMENTE")
        print("="*60)
        print("\n📊 RESUMEN DE DATOS:")
        print(f"   • Barrios: 2")
        print(f"   • Usuarios: 8 (2 admins, 3 workers, 3 clientes)")
        print(f"   • Propiedades: 4")
        print(f"   • Visitas: 4")
        print(f"   • Tareas: 5")
        print(f"   • Permisos: Configurados para todos los roles")
        
        print("\n🔑 CREDENCIALES DE PRUEBA:")
        print("\n   ADMINS:")
        print(f"   • admin@canopia.com / admin123")
        print(f"   • admin@riviera.com / admin123")
        print("\n   WORKERS:")
        print(f"   • juan.perez@canopia.com / worker123")
        print(f"   • maria.gomez@canopia.com / worker123")
        print(f"   • carlos.lopez@riviera.com / worker123")
        print("\n   CLIENTES:")
        print(f"   • cliente1@canopia.com / client123")
        print(f"   • cliente2@canopia.com / client123")
        print(f"   • cliente1@riviera.com / client123")
        
        print("\n🚀 PRÓXIMOS PASOS:")
        print("   1. Iniciá el backend: uv run main.py")
        print("   2. Visitá http://localhost:8000/docs")
        print("   3. Hacé login con cualquier usuario de arriba")
        print("   4. Probá los endpoints según el rol")
        
        print("\n💡 TIPS:")
        print("   • Para resetear la DB: RESET_DB=true uv run python seed.py")
        print("   • Para tablas vacías: RESET_DB=true SEED_DB=false uv run python seed.py")
        print("   • O configurá las variables en tu archivo .env")
        print("\n" + "="*60)
        
    except Exception as e:
        db.rollback()
        print(f"\n❌ Error durante el seed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_db()
