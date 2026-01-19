from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

from app.database import settings, engine, Base
from app.routes import visits, tasks, auth, permissions, neighborhoods, users, properties, cloudinary


# ==================== Database Initialization ====================
def init_database():
    """Initialize database tables and optionally seed data."""
    reset_db = settings.RESET_DB
    print(f"\n🔍 RESET_DB value: {reset_db}")
    
    if reset_db:
        print("\n" + "="*60)
        print("♻️  RESET_DB=true → Reseteando base de datos completa...")
        print("="*60)
        Base.metadata.drop_all(bind=engine)
        print("✅ Tablas borradas.")
        print("🏗️  Recreando tablas...")
        Base.metadata.create_all(bind=engine)
        print("✅ Tablas recreadas.")
        
        # Auto-ejecutar seed cuando se resetea
        try:
            from seed import seed_db as run_seed
            print("\n🌱 Cargando datos iniciales...")
            run_seed()
            print("✅ Datos cargados correctamente.")
        except Exception as e:
            print(f"⚠️  Error al ejecutar seed: {e}")
            import traceback
            traceback.print_exc()
    else:
        print("🏗️  Verificando tablas...")
        Base.metadata.create_all(bind=engine)
        print("✅ Tablas verificadas.")


# Initialize database on startup
init_database()

# Initialize FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    description="Multi-tenant backend for neighborhood management system with granular permissions",
    version="2.0.0",
    debug=settings.DEBUG
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",  # Frontend Next.js
        "http://127.0.0.1:3000",
        "*"  # Permitir todas (solo para desarrollo)
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(neighborhoods.router)
app.include_router(users.router)
app.include_router(properties.router)
app.include_router(visits.router)
app.include_router(tasks.router)
app.include_router(permissions.router)
app.include_router(cloudinary.router)


# ==================== Root Endpoint ====================
@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": f"Welcome to {settings.APP_NAME} API",
        "version": "2.0.0",
        "features": [
            "Multi-tenant architecture",
            "Role-based access control (RBAC)",
            "Granular permissions by module and action",
            "JWT authentication"
        ],
        "docs": "/docs"
    }


# ==================== Health Check ====================
@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return neighborhood


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
