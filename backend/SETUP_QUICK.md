# 🚀 GUÍA RÁPIDA: Inicialización de Base de Datos

## 📌 Paso a Paso

### **1️⃣ Primera vez (Setup inicial)**

```bash
# 1. Crear archivo .env desde el ejemplo
cp .env.example .env

# 2. Editar .env con tus datos
# DATABASE_URL=postgresql://usuario:password@localhost:5432/nombre_bd
# RESET_DB=true
# SEED_DB=true

# 3. Levantar el servidor (automáticamente resetea y carga datos)
uv run fastapi dev main.py
```

**✅ Resultado:** Base de datos creada con datos de prueba, servidor corriendo

---

### **2️⃣ Desarrollo normal (BD ya existe)**

```bash
# 1. Configurar .env para NO resetear
# RESET_DB=false
# SEED_DB=true

# 2. Levantar servidor
uv run fastapi dev main.py
```

**✅ Resultado:** BD sin cambios, servidor corriendo

---

### **3️⃣ Resetear BD manualmente**

```bash
# Opción A: Modificar .env
# RESET_DB=true
# Luego: uv run fastapi dev main.py

# Opción B: Variable de entorno temporal (recomendado)
RESET_DB=true uv run seed.py
```

**✅ Resultado:** BD borrada y recreada con datos frescos

---

## 🎯 Escenarios Comunes

| Escenario | RESET_DB | SEED_DB | Comando | Resultado |
|-----------|----------|---------|---------|-----------|
| **Primera instalación** | `true` | `true` | `uv run fastapi dev main.py` | BD nueva + datos |
| **Desarrollo diario** | `false` | `true` | `uv run fastapi dev main.py` | BD sin cambios |
| **Resetear todo** | `true` | `true` | `uv run seed.py` | BD limpia + datos |
| **Solo estructura** | `true` | `false` | `uv run seed.py` | BD vacía |
| **Error de columnas** | `true` | `true` | `uv run fastapi dev main.py` | BD corregida |

---

## 🐛 Solución de Errores

### ❌ Error: "column ... does not exist"
**Causa:** La BD no tiene las columnas actualizadas del modelo

**Solución:**
```bash
# En .env: RESET_DB=true
uv run fastapi dev main.py
```

### ❌ Error: "La base de datos ya tiene datos"
**Causa:** Intentás hacer seed sin resetear y la BD ya tiene datos

**Solución:**
```bash
# Si querés mantener datos: no hacer nada
# Si querés resetear:
RESET_DB=true uv run seed.py
```

---

## 📧 Usuarios de Prueba (después del seed)

### **Canopia Central**
- **Admin:** `admin@canopia.com` / `admin123`
- **Worker:** `juan.perez@canopia.com` / `worker123`
- **Cliente:** `cliente1@canopia.com` / `client123`

### **Riviera del Norte**
- **Admin:** `admin@riviera.com` / `admin123`
- **Worker:** `carlos.lopez@riviera.com` / `worker123`
- **Cliente:** `cliente1@riviera.com` / `client123`

---

## 🔐 Importante

⚠️ **NUNCA** usar `RESET_DB=true` en producción
⚠️ Cambiar las contraseñas de prueba en producción
⚠️ El SECRET_KEY del .env debe ser único y seguro en producción
