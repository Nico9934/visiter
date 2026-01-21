"""Visiter Backend - Multi-tenant Neighborhood Management System."""
from contextlib import asynccontextmanager
import uvicorn

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse

from app.database import settings, engine, Base
from app.routes import auth, neighborhoods, visits, tasks, permissions, users, properties, cloudinary, stats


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


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Maneja el ciclo de vida de la aplicación."""
    print("🚀 Iniciando Visiter API...")
    print(f"📊 Conectando a base de datos: {settings.DATABASE_URL.split('@')[1]}")
    
    # Initialize database on startup
    init_database()
    
    print("✅ FastAPI listo")
    print("💡 Recordá ejecutar migraciones: alembic upgrade head")
    
    yield
    
    print("👋 Cerrando Visiter API...")


# Initialize FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    description="Multi-tenant backend for neighborhood management system with granular permissions",
    version="2.0.0",
    debug=settings.DEBUG,
    lifespan=lifespan
)


# ==================== Exception Handlers ====================
@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """Maneja todas las excepciones no capturadas."""
    print(f"❌ Excepción no manejada en {request.url} - {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "message": "Error interno del servidor",
            "detail": str(exc) if settings.DEBUG else "Internal server error"
        }
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """Maneja las excepciones HTTPException."""
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "message": exc.detail,
            "detail": None
        }
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Maneja errores de validación de requests."""
    errors = exc.errors()
    fields = [
        {
            "field": ".".join(str(loc) for loc in error["loc"] if isinstance(loc, (str, int))),
            "message": error["msg"],
        }
        for error in errors
    ]
    
    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "message": "Error de validación",
            "errors": fields
        }
    )


# ==================== CORS Middleware ====================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En producción, especificar URLs del frontend
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


# ==================== Include Routers ====================
print("📦 Cargando routers...")
app.include_router(auth.router)
app.include_router(neighborhoods.router)
app.include_router(users.router)
app.include_router(properties.router)
app.include_router(visits.router)
app.include_router(tasks.router)
app.include_router(permissions.router)
app.include_router(cloudinary.router)
app.include_router(stats.router)


# ==================== Root Endpoints ====================
@app.get("/")
async def root():
    """Redirecciona a /docs."""
    return RedirectResponse(url="/docs")


@app.get("/health")
async def health_check():
    """Verifica el estado de la API."""
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "version": "2.0.0"
    }


# ==================== Run Server ====================
if __name__ == "__main__":
    kwargs = dict(
        app="main:app",
        host="0.0.0.0",
        port=8000,
        log_level="info",
    )
    
    if settings.DEBUG:
        kwargs["reload"] = True
        print("🔥 Modo desarrollo - Hot reload activado")
    else:
        app.docs_url = None
        app.redoc_url = None
        print("🔒 Modo producción - Docs deshabilitados")
    
    uvicorn.run(**kwargs)
