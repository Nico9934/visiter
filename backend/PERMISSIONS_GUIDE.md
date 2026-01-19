# Sistema de Permisos Granulares - Inviter Backend

## 🎯 Sistema Implementado

He implementado un **sistema completo de permisos granulares** basado en módulos y acciones, similar al ejemplo que me pasaste.

## 🔐 Arquitectura de Permisos

### Modelo Permission

Cada permiso controla el acceso a un **módulo específico** para un **rol específico** dentro de un **barrio**:

```python
Permission(
    neighborhood_id=1,
    role=UserRole.WORKER,
    module=PermissionModule.VISITS,
    can_read=True,      # Puede ver visitas
    can_create=False,   # No puede crear visitas
    can_update=True,    # Puede actualizar visitas
    can_delete=False    # No puede eliminar visitas
)
```

### Módulos Disponibles

```python
class PermissionModule(str, enum.Enum):
    NEIGHBORHOODS = "neighborhoods"
    USERS = "users"
    PROPERTIES = "properties"
    VISITS = "visits"
    TASKS = "tasks"
    PERMISSIONS = "permissions"
```

### Acciones Disponibles

- `read` - Leer/Listar recursos
- `create` - Crear nuevos recursos
- `update` - Actualizar recursos existentes
- `delete` - Eliminar recursos

## 🛠️ Uso en Endpoints

### Dependency `require_permission`

Similar al ejemplo que me pasaste:

```python
from app.dependencies import require_permission
from app.models import PermissionModule

@router.get(
    "/visits/",
    dependencies=[Depends(require_permission(PermissionModule.VISITS, "read"))]
)
async def list_visits():
    # Solo usuarios con permiso de lectura en módulo VISITS
    ...

@router.post(
    "/visits/",
    dependencies=[Depends(require_permission(PermissionModule.VISITS, "create"))]
)
async def create_visit():
    # Solo usuarios con permiso de creación en módulo VISITS
    ...
```

### Lógica del Middleware

1. **ADMIN siempre tiene acceso completo** - Bypass automático
2. Para otros roles:
   - Busca el registro de `Permission` para ese rol + módulo + barrio
   - Verifica si la acción específica está permitida
   - Si no hay permiso o está en `False` → HTTP 403

## 📡 Nuevos Endpoints

### Auth Router (`/auth`)

```bash
POST   /auth/register     # Registrar nuevo usuario
POST   /auth/login        # Iniciar sesión (obtener JWT)
POST   /auth/logout       # Cerrar sesión
POST   /auth/refresh      # Renovar token
GET    /auth/me          # Info del usuario actual
```

### Permissions Router (`/permissions`)

```bash
POST   /permissions/           # Crear permiso (solo ADMIN)
GET    /permissions/           # Listar permisos del barrio
GET    /permissions/{id}       # Ver permiso específico
PATCH  /permissions/{id}       # Actualizar permiso (solo ADMIN)
DELETE /permissions/{id}       # Eliminar permiso (solo ADMIN)
POST   /permissions/seed       # 🌱 Crear permisos por defecto
```

## 🌱 Seed de Permisos

Endpoint especial para crear configuración inicial:

```bash
POST /permissions/seed
Authorization: Bearer <admin-token>
```

Crea automáticamente:

**ADMIN:**
- ✅ Full access a todos los módulos

**WORKER:**
- ✅ Read + Update en `visits` y `tasks`
- ✅ Create en `tasks`
- ✅ Read en `properties`

**CLIENT:**
- ✅ Read en `visits`, `tasks`, `properties`
- ⚠️ Las tareas extra se manejan por endpoint especial `/tasks/extra`

## 🔄 Flujo de Trabajo

### 1. Setup Inicial

```bash
# 1. Crear barrio
POST /neighborhoods
{
  "name": "Barrio Las Flores"
}

# 2. Registrar admin
POST /auth/register
{
  "email": "admin@barrio.com",
  "password": "admin123",
  "role": "ADMIN",
  "neighborhood_id": 1
}

# 3. Login como admin
POST /auth/login
username: admin@barrio.com
password: admin123

# 4. Seed permisos por defecto
POST /permissions/seed
Authorization: Bearer <admin-token>
```

### 2. Crear Usuarios

```bash
# Registrar trabajador
POST /auth/register
{
  "email": "worker@barrio.com",
  "password": "worker123",
  "role": "WORKER",
  "neighborhood_id": 1
}

# Registrar cliente
POST /auth/register
{
  "email": "cliente@barrio.com",
  "password": "cliente123",
  "role": "CLIENT",
  "neighborhood_id": 1
}
```

### 3. Personalizar Permisos (Opcional)

```bash
# Dar permiso a WORKER para crear visitas
PATCH /permissions/{id}
{
  "can_create": true
}
```

## 🔍 Ejemplos de Uso

### Trabajador intenta listar visitas

```bash
GET /visits/
Authorization: Bearer <worker-token>
```

✅ **Funciona** - WORKER tiene `can_read=True` en módulo VISITS

### Trabajador intenta crear visita

```bash
POST /visits/
Authorization: Bearer <worker-token>
```

❌ **Error 403** - WORKER tiene `can_create=False` en módulo VISITS

### Cliente solicita tarea extra

```bash
POST /tasks/extra
Authorization: Bearer <client-token>
{
  "visit_id": 1,
  "description": "Podar el árbol grande",
  "photo_url": "https://supabase.com/foto.jpg"
}
```

✅ **Funciona** - Endpoint especial sin check de permisos, verifica que sea CLIENT y dueño de la propiedad

### Admin aprueba tarea extra

```bash
PATCH /tasks/{task_id}
Authorization: Bearer <admin-token>
{
  "extra_status": "APPROVED"
}
```

✅ **Funciona** - ADMIN tiene full access

## 📊 Diferencias con el Sistema Anterior

| Aspecto | Antes | Ahora |
|---------|-------|-------|
| Control de acceso | Solo por rol (hardcoded) | Por módulo + acción configurable |
| Flexibilidad | Fija | ADMIN puede personalizar |
| Granularidad | Baja (ADMIN vs otros) | Alta (4 acciones x 6 módulos) |
| Auth | En main.py | Router separado `/auth` |
| Logout | ❌ No existía | ✅ Implementado |
| Refresh token | ❌ No existía | ✅ Implementado |

## 🚀 Próximos Pasos

1. **Instalar dependencias actualizadas**
2. **Generar migración** con Alembic (detectará el nuevo modelo Permission)
3. **Aplicar migración** a la base de datos
4. **Seed permisos** por defecto para cada barrio
5. **Probar** en Swagger UI (`/docs`)

## ⚙️ Comandos

```powershell
cd backend

# Activar venv
.\venv\Scripts\Activate.ps1

# Generar migración
alembic revision --autogenerate -m "Add permissions system"

# Aplicar migración
alembic upgrade head

# Correr servidor
uvicorn app.main:app --reload
```

Visitá `http://localhost:8000/docs` para probar todos los endpoints interactivamente! 🎉
