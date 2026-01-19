# Inviter Backend - Multi-tenant Neighborhood Management System

Backend escalable construido con FastAPI, SQLAlchemy 2.0 y PostgreSQL con arquitectura multi-tenant.

## � Documentación

- **[DB_MANAGEMENT.md](DB_MANAGEMENT.md)** - 🗄️ Guía completa de gestión de base de datos (Desarrollo vs Producción, Alembic, Migraciones)
- **[PERMISSIONS_GUIDE.md](PERMISSIONS_GUIDE.md)** - 🔐 Sistema de permisos granular

## �📋 Stack Tecnológico

- **FastAPI** - Framework web moderno y rápido
- **SQLAlchemy 2.0** - ORM para Python
- **PostgreSQL** - Base de datos relacional
- **Alembic** - Gestión de migraciones
- **Pydantic v2** - Validación de datos
- **JWT** - Autenticación basada en tokens

## 🏗️ Estructura del Proyecto

```
backend/
├── alembic/                  # Migraciones de base de datos
│   ├── versions/             # Scripts de migración
│   ├── env.py               # Configuración de Alembic
│   └── script.py.mako       # Template para migraciones
├── app/
│   ├── __init__.py
│   ├── main.py              # Aplicación FastAPI principal
│   ├── database.py          # Configuración de SQLAlchemy
│   ├── models.py            # Modelos de base de datos
│   ├── schemas.py           # Esquemas Pydantic
│   ├── dependencies.py      # Dependencias y autenticación
│   └── routes/              # Endpoints de la API
│       ├── __init__.py
│       ├── visits.py        # Endpoints de visitas
│       └── tasks.py         # Endpoints de tareas
├── .env                     # Variables de entorno (no subir a Git)
├── .env.example             # Ejemplo de variables de entorno
├── .gitignore
├── requirements.txt         # Dependencias de Python
└── alembic.ini             # Configuración de Alembic
```

## 🚀 Instalación y Configuración

### 1. Crear entorno virtual

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### 2. Instalar dependencias

```powershell
pip install -r requirements.txt
```

### 3. Configurar variables de entorno

El archivo `.env` ya está configurado con la conexión a tu base de datos PostgreSQL en el puerto 5435.

**IMPORTANTE:** Cambia el `SECRET_KEY` en producción por una clave segura de al menos 32 caracteres.

### 4. Generar la primera migración

```powershell
alembic revision --autogenerate -m "Initial migration"
```

### 5. Aplicar las migraciones

```powershell
alembic upgrade head
```

### 6. Ejecutar el servidor

```powershell
uvicorn app.main:app --reload
```

El servidor estará disponible en: `http://localhost:8000`

Documentación interactiva: `http://localhost:8000/docs`

## 📊 Modelos de Datos

### Neighborhood (Barrio)
- Multi-tenant: Cada barrio es un tenant independiente
- Aísla completamente los datos entre diferentes barrios

### User (Usuario)
- Roles: `ADMIN`, `WORKER`, `CLIENT`
- Autenticación JWT
- Pertenece a un neighborhood

### Property (Propiedad)
- Lote y manzana únicos por barrio
- Propietario (CLIENT)
- Pertenece a un neighborhood

### Visit (Visita)
- Asignada a un WORKER
- Estados: `PLANNED`, `IN_PROGRESS`, `COMPLETED`
- Fecha programada

### Task (Tarea)
- Pertenece a una visita
- Puede ser extra (solicitud de cliente)
- Estados para extras: `PENDING`, `APPROVED`, `REJECTED`
- Soporte para foto_url (Supabase)

## 🔐 Endpoints Principales

### Autenticación
- `POST /auth/register` - Registrar nuevo usuario
- `POST /auth/login` - Iniciar sesión (retorna JWT)
- `GET /auth/me` - Información del usuario actual

### Neighborhoods
- `POST /neighborhoods` - Crear nuevo barrio
- `GET /neighborhoods/{id}` - Obtener barrio por ID

### Visits (Solo ADMIN puede crear)
- `POST /visits/` - Crear nueva visita ⚠️ **Solo ADMIN**
- `GET /visits/` - Listar visitas (filtradas por rol y neighborhood)
- `GET /visits/{id}` - Obtener visita específica
- `PATCH /visits/{id}` - Actualizar visita
- `DELETE /visits/{id}` - Eliminar visita ⚠️ **Solo ADMIN**

### Tasks
- `POST /tasks/` - Crear tarea regular
- `POST /tasks/extra` - Solicitar tarea extra ⚠️ **Solo CLIENT**
- `GET /tasks/{id}` - Obtener tarea
- `GET /tasks/visit/{visit_id}` - Listar tareas de una visita
- `PATCH /tasks/{id}` - Actualizar tarea
- `DELETE /tasks/{id}` - Eliminar tarea ⚠️ **Solo ADMIN**

## 🔒 Seguridad y Permisos

### Aislamiento Multi-tenant
Todos los endpoints verifican que el usuario solo pueda acceder a recursos de su propio neighborhood.

### Roles y Permisos

**ADMIN:**
- Crear, editar y eliminar visitas
- Aprobar/rechazar tareas extra
- Gestión completa de su neighborhood

**WORKER:**
- Ver visitas asignadas
- Actualizar estado de visitas
- Crear y actualizar tareas regulares

**CLIENT:**
- Ver visitas a sus propiedades
- Solicitar tareas extra
- No puede modificar tareas directamente

## 🗃️ Migraciones con Alembic

El archivo `alembic/env.py` está configurado para **detectar automáticamente** todos los modelos en `app/models.py`.

### Comandos útiles:

```powershell
# Generar migración automática (detecta cambios en models.py)
alembic revision --autogenerate -m "Descripción del cambio"

# Aplicar migraciones pendientes
alembic upgrade head

# Ver historial de migraciones
alembic history

# Revertir última migración
alembic downgrade -1

# Ver estado actual
alembic current
```

## 📝 Notas Importantes

1. **Variables de entorno:** El `.env` contiene credenciales. Nunca lo subas a Git (ya está en .gitignore).

2. **SECRET_KEY:** Usa una clave aleatoria segura en producción:
   ```python
   import secrets
   print(secrets.token_urlsafe(32))
   ```

3. **CORS:** En producción, cambia `allow_origins=["*"]` en `main.py` por las URLs específicas de tu frontend.

4. **Supabase:** El campo `photo_url` en Task está listo para guardar URLs. El frontend subirá las fotos y te pasará la URL.

## 🧪 Flujo de Trabajo Típico

1. Crear un neighborhood
2. Registrar usuarios (ADMIN, WORKER, CLIENT) para ese neighborhood
3. El ADMIN crea properties para los CLIENTs
4. El ADMIN programa visits y asigna WORKERs
5. Los WORKERs actualizan el estado de las visitas
6. Los CLIENTs pueden solicitar tareas extra
7. El ADMIN aprueba/rechaza tareas extra

## 📚 Documentación Interactiva

Una vez que el servidor esté corriendo, visita:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
