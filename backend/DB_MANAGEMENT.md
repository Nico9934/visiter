# 🗄️ Gestión de Base de Datos - Inviter Backend

## 📋 Tabla de Contenidos

- [Desarrollo vs Producción](#desarrollo-vs-producción)
- [Variables de Entorno](#variables-de-entorno)
- [Flujo de Desarrollo](#flujo-de-desarrollo)
- [Flujo de Producción](#flujo-de-producción)
- [Comandos Alembic](#comandos-alembic)
- [Troubleshooting](#troubleshooting)

---

## 🔄 Desarrollo vs Producción

### ⚠️ IMPORTANTE: Diferencias Críticas

| Aspecto | Desarrollo | Producción |
|---------|------------|------------|
| **RESET_DB** | Puede ser `true` | **SIEMPRE `false`** |
| **Migraciones** | Opcional (RESET_DB recrea todo) | **OBLIGATORIO (Alembic)** |
| **Datos** | Se pierden con RESET | Se preservan |
| **Seed** | Se ejecuta automáticamente | Manual si es necesario |

---

## 🔐 Variables de Entorno

### Archivo `.env`

```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/db_name

# JWT
SECRET_KEY=your-secret-key-min-32-chars
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080

# Application
APP_NAME=Inviter
DEBUG=True

# ⚠️ RESET_DB - SOLO DESARROLLO
RESET_DB=false
```

### ⚠️ RESET_DB - Comportamiento

#### `RESET_DB=true` (SOLO Desarrollo)
```python
# Al iniciar la aplicación:
1. DROP ALL tables → ❌ Todos los datos se pierden
2. CREATE ALL tables → ✅ Tablas vacías
3. Ejecuta seed.py → ✅ Datos de prueba cargados
```

#### `RESET_DB=false` (Desarrollo y Producción)
```python
# Al iniciar la aplicación:
1. Verifica tablas existentes
2. Crea solo las que faltan
3. NO ejecuta seed
4. NO borra datos
```

---

## 🛠️ Flujo de Desarrollo

### Opción 1: Reset Completo (Rápido pero Destructivo)

**Cuándo usar:**
- Al inicio del proyecto
- Cuando quieres datos frescos de prueba
- Cuando cambiaste muchos modelos

**Pasos:**
```bash
# 1. Configurar .env
RESET_DB=true

# 2. Iniciar servidor
uv run main.py

# ✅ La BD se borra y recrea automáticamente con datos de prueba
```

### Opción 2: Migraciones (Recomendado)

**Cuándo usar:**
- Cuando tienes datos que quieres conservar
- Para cambios incrementales en modelos
- Para prepararte para producción

**Pasos:**
```bash
# 1. Asegurar RESET_DB=false en .env
RESET_DB=false

# 2. Modificar modelos en app/models.py
# Ejemplo: agregar columna 'phone' a User

# 3. Crear migración automática
uv run alembic revision --autogenerate -m "add phone to users"

# 4. Revisar archivo generado en alembic/versions/
# ⚠️ IMPORTANTE: Revisar que la migración sea correcta

# 5. Aplicar migración
uv run alembic upgrade head

# ✅ Cambios aplicados sin perder datos
```

---

## 🚀 Flujo de Producción

### ⚠️ REGLAS CRÍTICAS

1. **NUNCA** usar `RESET_DB=true`
2. **SIEMPRE** usar migraciones de Alembic
3. **SIEMPRE** revisar migraciones antes de aplicarlas
4. **SIEMPRE** hacer backup antes de migrar

### Proceso Correcto

```bash
# 1. Configurar .env en producción
RESET_DB=false
DEBUG=False

# 2. En desarrollo: crear migración
uv run alembic revision --autogenerate -m "descripción del cambio"

# 3. Revisar archivo de migración generado
# Verificar upgrade() y downgrade()

# 4. Probar migración en ambiente de desarrollo
uv run alembic upgrade head

# 5. Si funciona, commitear migración a git
git add alembic/versions/xxxxx_descripcion.py
git commit -m "Add migration: descripción"

# 6. En producción: pull y migrar
git pull
uv run alembic upgrade head

# ✅ Cambios aplicados en producción sin perder datos
```

---

## 📜 Comandos Alembic

### Crear Migraciones

```bash
# Migración automática (detecta cambios en modelos)
uv run alembic revision --autogenerate -m "descripción"

# Migración manual (archivo vacío)
uv run alembic revision -m "descripción"
```

### Aplicar Migraciones

```bash
# Aplicar todas las migraciones pendientes
uv run alembic upgrade head

# Aplicar hasta una revisión específica
uv run alembic upgrade <revision_id>

# Aplicar solo la siguiente migración
uv run alembic upgrade +1
```

### Revertir Migraciones

```bash
# Revertir última migración
uv run alembic downgrade -1

# Revertir hasta una revisión específica
uv run alembic downgrade <revision_id>

# Revertir todas las migraciones
uv run alembic downgrade base
```

### Ver Estado

```bash
# Ver historial de migraciones
uv run alembic history

# Ver migración actual
uv run alembic current

# Ver migraciones pendientes
uv run alembic heads
```

### Marcar Migración

```bash
# Marcar migración como aplicada sin ejecutarla
# ⚠️ Usar solo si la migración ya está aplicada manualmente
uv run alembic stamp head
```

---

## 🐛 Troubleshooting

### Problema: RESET_DB no funciona

**Síntoma:**
```
✅ Tablas verificadas.  # Debería decir "Tablas recreadas"
```

**Solución:**
```bash
# 1. Verificar que .env existe y tiene RESET_DB=true
cat backend/.env

# 2. Verificar que load_dotenv() está en database.py
# Debe estar ANTES de class Settings

# 3. Reiniciar servidor completamente
# Ctrl+C y volver a ejecutar uv run main.py
```

### Problema: Columna duplicada en migración

**Síntoma:**
```
DuplicateColumn: column "active" already exists
```

**Solución:**
```bash
# Marcar migración como aplicada sin ejecutarla
uv run alembic stamp head
```

### Problema: Migración no detecta cambios

**Síntoma:**
```
INFO [alembic.autogenerate.compare] Detected no changes
```

**Solución:**
```bash
# 1. Verificar que el modelo está importado en alembic/env.py
# target_metadata = Base.metadata

# 2. Verificar que el modelo hereda de Base
# class MyModel(Base):

# 3. Crear migración manual
uv run alembic revision -m "manual migration"
# Luego editar el archivo generado
```

### Problema: Error al conectar a base de datos

**Síntoma:**
```
sqlalchemy.exc.OperationalError: could not connect to server
```

**Solución:**
```bash
# 1. Verificar que PostgreSQL está corriendo
docker ps  # o el comando de tu sistema

# 2. Verificar DATABASE_URL en .env
# Formato: postgresql://user:password@host:port/database

# 3. Probar conexión
psql -h localhost -p 5435 -U admin -d inviter_db
```

---

## 📝 Ejemplo Completo: Agregar Campo a Modelo

### 1. Modificar Modelo

```python
# app/models.py
class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True)
    email = Column(String, unique=True)
    phone = Column(String, nullable=True)  # ✅ NUEVO CAMPO
```

### 2. Crear Migración

```bash
uv run alembic revision --autogenerate -m "add phone to users"
```

### 3. Revisar Migración Generada

```python
# alembic/versions/xxxxx_add_phone_to_users.py

def upgrade() -> None:
    op.add_column('users', sa.Column('phone', sa.String(), nullable=True))

def downgrade() -> None:
    op.drop_column('users', 'phone')
```

### 4. Aplicar Migración

```bash
# En desarrollo
uv run alembic upgrade head

# Verificar
uv run alembic current
```

### 5. Actualizar Schema

```python
# app/schemas.py
class UserCreate(BaseModel):
    email: EmailStr
    phone: Optional[str] = None  # ✅ AGREGAR

class UserResponse(UserBase):
    id: int
    phone: Optional[str]  # ✅ AGREGAR
```

### 6. Deploy a Producción

```bash
# En servidor de producción
git pull origin main
uv run alembic upgrade head
```

---

## ✅ Checklist Pre-Producción

- [ ] `RESET_DB=false` en `.env`
- [ ] `DEBUG=False` en `.env`
- [ ] Todas las migraciones están en git
- [ ] Migraciones probadas en desarrollo
- [ ] Backup de base de datos creado
- [ ] SECRET_KEY cambiado del valor por defecto
- [ ] DATABASE_URL apunta a BD de producción
- [ ] Alembic version table existe (`alembic_version`)

---

## 📚 Recursos

- [Alembic Docs](https://alembic.sqlalchemy.org/)
- [SQLAlchemy Migrations](https://docs.sqlalchemy.org/en/20/orm/versioning.html)
- [Pydantic Settings](https://docs.pydantic.dev/latest/concepts/pydantic_settings/)

---

**✨ Siguiendo estos flujos, tendrás una gestión de base de datos profesional tanto en desarrollo como en producción.**
