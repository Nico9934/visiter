# 🔄 Guía de Migraciones con Alembic

## ¿Por qué NO usar `Base.metadata.create_all()`?

### ❌ Problemas de `create_all()`
1. **Solo crea, NO modifica**: Si agregás una columna nueva, `create_all()` no la agrega a tablas existentes
2. **Sin historial**: No hay registro de cambios realizados
3. **Sin rollback**: No podés deshacer migraciones
4. **Desincronización**: Alembic no sabe qué cambios aplicaste
5. **Peligroso en producción**: Puede causar pérdida de datos o inconsistencias

### ✅ Ventajas de Alembic
- **Migraciones incrementales**: Agrega, modifica o elimina columnas sin perder datos
- **Versionado**: Cada cambio tiene un registro con timestamp y descripción
- **Rollback**: Podés volver atrás si algo sale mal
- **Auditoría**: Sabés exactamente qué cambios se hicieron y cuándo
- **Team collaboration**: Todo el equipo usa las mismas migraciones

---

## 🛠️ Flujo de Desarrollo

### 1. Desarrollo Local (Primera vez)

```bash
# Crear base de datos PostgreSQL (Docker)
docker run -d \
  --name visiter-db \
  -e POSTGRES_DB=visiter_db \
  -e POSTGRES_USER=admin \
  -e POSTGRES_PASSWORD=visiter_pass \
  -p 5435:5432 \
  -v visiter-db-data:/var/lib/postgresql/data \
  postgres:15

# Aplicar todas las migraciones
cd backend
uv run alembic upgrade head

# Poblar con datos de prueba
uv run python seed.py
```

### 2. Modificar Modelos (desarrollo iterativo)

#### Paso 1: Editar el modelo
```python
# app/models.py
class Task(Base):
    __tablename__ = "tasks"
    
    # ANTES
    # status = Column(String(50))
    
    # DESPUÉS: Agregamos una nueva columna
    priority = Column(String(20), default="medium", nullable=False)
```

#### Paso 2: Crear migración automática
```bash
# Alembic detecta los cambios automáticamente
uv run alembic revision --autogenerate -m "add priority to tasks"

# Se crea: alembic/versions/abc123_add_priority_to_tasks.py
```

#### Paso 3: Revisar la migración generada
```python
# alembic/versions/abc123_add_priority_to_tasks.py

def upgrade():
    # Alembic generó esto automáticamente:
    op.add_column('tasks', 
        sa.Column('priority', sa.String(20), nullable=False, server_default='medium')
    )
    # ⚠️ IMPORTANTE: Revisá que el server_default esté bien
    # Para columnas NOT NULL en tablas con datos, necesitas un default

def downgrade():
    op.drop_column('tasks', 'priority')
```

#### Paso 4: Aplicar la migración
```bash
# Aplicar cambios a la BD
uv run alembic upgrade head

# Si algo sale mal, podés volver atrás:
uv run alembic downgrade -1
```

### 3. Desarrollo Local (Reset completo)

Si querés empezar desde cero (⚠️ **borra todos los datos**):

```bash
# Opción A: Usar RESET_DB (más rápido para desarrollo)
# En .env:
RESET_DB=true

# Ejecutar API (recrea tablas desde models.py)
uv run python main.py

# Poblar
uv run python seed.py

# ⚠️ IMPORTANTE: Después de resetear, sincronizar Alembic:
uv run alembic stamp head
```

```bash
# Opción B: Usar solo Alembic (más realista a producción)
# Borrar y recrear BD
docker rm -f visiter-db
docker volume rm visiter-db-data

# Recrear contenedor
docker run -d --name visiter-db ...

# Aplicar todas las migraciones
uv run alembic upgrade head

# Poblar
uv run python seed.py
```

---

## 🚀 Flujo de Producción

### Deployment en Render (o similar)

#### 1. Build Command
```bash
# Render ejecuta esto al deployar
pip install -r requirements.txt
```

#### 2. Start Command
```bash
# CRÍTICO: Aplicar migraciones ANTES de iniciar el server
alembic upgrade head && uvicorn main:app --host 0.0.0.0 --port $PORT
```

#### 3. Variables de Entorno
```env
# .env en Render (NO commitear)
DATABASE_URL=postgresql://user:pass@host:5432/visiter_db
SECRET_KEY=tu_secret_key_super_segura_de_32_chars_minimo
DEBUG=false
ENVIRONMENT=production
RESET_DB=false  # ⚠️ SIEMPRE false en producción
```

### Proceso de Deploy con cambios de BD

1. **Desarrollo**: Creás migración localmente
   ```bash
   uv run alembic revision --autogenerate -m "add new column"
   ```

2. **Git**: Commiteas la migración
   ```bash
   git add alembic/versions/
   git commit -m "feat: add new column to table"
   git push origin main
   ```

3. **Render**: Auto-deploy ejecuta
   ```bash
   # Start command:
   alembic upgrade head  # ← Aplica tu nueva migración
   uvicorn main:app ...
   ```

4. **Resultado**: Tu producción tiene la nueva columna sin downtime

---

## 🔍 Comandos Útiles

### Ver estado de migraciones
```bash
# Qué migración está aplicada actualmente
uv run alembic current

# Historial de todas las migraciones
uv run alembic history

# Ver diferencias entre models.py y BD (sin aplicar)
uv run alembic check
```

### Marcar migraciones sin ejecutar
```bash
# Si creaste tablas con create_all() y querés sincronizar Alembic:
uv run alembic stamp head

# Marcar una migración específica
uv run alembic stamp abc123
```

### Rollback
```bash
# Volver 1 migración
uv run alembic downgrade -1

# Volver a una migración específica
uv run alembic downgrade abc123

# Volver al principio (⚠️ borra todo)
uv run alembic downgrade base
```

### Crear migración vacía (para data migrations)
```bash
# Para scripts SQL custom
uv run alembic revision -m "migrate user data"

# Editás manualmente:
def upgrade():
    op.execute("UPDATE users SET role='ADMIN' WHERE email='admin@example.com'")
```

---

## 📋 Checklist de Mejores Prácticas

### ✅ En Desarrollo
- [ ] Usar `RESET_DB=true` solo para resetear desde cero
- [ ] Crear migraciones con `--autogenerate` después de cambiar models
- [ ] SIEMPRE revisar migraciones generadas antes de aplicar
- [ ] Testear rollback (`downgrade -1`) antes de commitear

### ✅ Antes de Commitear
- [ ] Migración probada localmente (upgrade + downgrade)
- [ ] Nombres descriptivos: `add_worker_id_to_tasks`, no `update1`
- [ ] Sin `create_all()` en código que va a producción
- [ ] Variables sensibles en `.env`, no en código

### ✅ En Producción
- [ ] `RESET_DB=false` SIEMPRE
- [ ] `alembic upgrade head` en start command
- [ ] Backups antes de migraciones complejas
- [ ] Monitorear logs durante deploy
- [ ] Plan de rollback listo

---

## 🐛 Troubleshooting

### "column already exists"
```bash
# La BD tiene columnas que Alembic no conoce
# Solución: Marcar como aplicadas
uv run alembic stamp head
```

### "can't locate revision"
```bash
# Archivos de migración faltantes o corrompidos
# Revisar: alembic/versions/ tiene todas las migraciones
# Commitear archivos de migración en git
```

### Migración generó código incorrecto
```bash
# Editar el archivo de migración ANTES de aplicar
# Revisar especialmente:
# - server_default para columnas NOT NULL
# - Tipos de datos correctos
# - Índices y foreign keys
```

### BD en estado inconsistente
```bash
# Opción 1: Resetear desarrollo
RESET_DB=true + uv run python main.py + alembic stamp head

# Opción 2: Producción - contactar DBA
# NO resetear producción sin backup
```

---

## 📚 Recursos

- [Alembic Documentation](https://alembic.sqlalchemy.org/)
- [SQLAlchemy Migrations Tutorial](https://alembic.sqlalchemy.org/en/latest/tutorial.html)
- [Render Deployment Guide](https://render.com/docs/deploy-fastapi)

---

## 🎯 TL;DR

**Desarrollo:**
```bash
# Cambiar modelo → crear migración → aplicar
uv run alembic revision --autogenerate -m "descripcion"
uv run alembic upgrade head
```

**Producción:**
```bash
# En start command de Render:
alembic upgrade head && uvicorn main:app --host 0.0.0.0 --port $PORT

# NUNCA usar RESET_DB=true en producción
```
