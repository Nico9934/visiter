"""
Main FastAPI application module.
Initializes the app, configures middleware, and includes all routers.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine, Base
from app.config import settings

print("🔧 Importing routers...")
from app.routes import visits, tasks, auth, permissions, neighborhoods, users, properties, cloudinary
print("🔧 About to import stats...")
from app.routes import stats
print("🔧 Stats imported successfully!")


# ==================== Database Initialization ====================
def init_database():
    """
    Initialize database tables and optionally seed data.
    Controlled by RESET_DB and SEED_DB environment variables.
    """
    reset_db = settings.RESET_DB
    
    print(f"\n🔍 Environment: {settings.ENVIRONMENT}")
    print(f"🔍 Debug Mode: {settings.DEBUG}")
    print(f"🔍 RESET_DB: {reset_db}")
    
    if reset_db:
        if settings.is_production:
            print("\n⚠️  WARNING: RESET_DB is enabled in PRODUCTION!")
            print("⚠️  Database reset is disabled in production for safety.")
            print("⚠️  Set RESET_DB=false in production environment.")
        else:
            print("\n" + "="*60)
            print("♻️  RESET_DB=true → Resetting entire database...")
            print("="*60)
            Base.metadata.drop_all(bind=engine)
            print("✅ Tables dropped.")
            print("🏗️  Recreating tables...")
            Base.metadata.create_all(bind=engine)
            print("✅ Tables recreated.")
            
            # Auto-execute seed when database is reset
            if settings.SEED_DB:
                try:
                    from seed import seed_db as run_seed
                    print("\n🌱 Loading initial data...")
                    run_seed()
                    print("✅ Data loaded successfully.")
                except Exception as e:
                    print(f"⚠️  Error executing seed: {e}")
                    import traceback
                    traceback.print_exc()
    else:
        print("🏗️  Verifying tables...")
        Base.metadata.create_all(bind=engine)
        print("✅ Tables verified.")


# Initialize database on startup
init_database()

# Initialize FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    description="Multi-tenant backend for neighborhood management system with granular permissions",
    version="2.0.0",
    debug=settings.DEBUG
)

# CORS Configuration - Uses settings from config.py
app.add_middleware(
    CORSMiddleware,
    **settings.get_cors_config()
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
app.include_router(stats.router)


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
    """
    Health check endpoint for monitoring.
    Returns application status and configuration info.
    """
    return {
        "status": "healthy",
        "environment": settings.ENVIRONMENT,
        "app_name": settings.APP_NAME,
        "debug": settings.DEBUG
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
