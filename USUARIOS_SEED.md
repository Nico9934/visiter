# 🌱 Seed de Datos - Visiter

## Usuarios de Prueba Configurados

El archivo `backend/seed.py` crea automáticamente usuarios de prueba para desarrollo.

### 📝 Credenciales de Acceso

#### 👨‍💼 Administradores
| Email | Contraseña | Barrio |
|-------|------------|--------|
| `admin@canopia.com` | `admin123` | Canopia Central |
| `admin@riviera.com` | `admin123` | Riviera del Norte |

#### 👷 Trabajadores
| Email | Contraseña | Barrio |
|-------|------------|--------|
| `juan.perez@canopia.com` | `worker123` | Canopia Central |
| `maria.gomez@canopia.com` | `worker123` | Canopia Central |
| `carlos.lopez@riviera.com` | `worker123` | Riviera del Norte |

#### 🏠 Clientes
| Email | Contraseña | Barrio |
|-------|------------|--------|
| `cliente1@canopia.com` | `client123` | Canopia Central |
| `cliente2@canopia.com` | `client123` | Canopia Central |
| `cliente1@riviera.com` | `client123` | Riviera del Norte |

---

## 🚀 Cómo Ejecutar el Seed

### 1️⃣ Desde la carpeta backend:

```bash
cd backend
uv run seed.py
```

### 2️⃣ Salida esperada:

```
🌱 Iniciando Seed de Inviter...

📍 Creando barrios...
   ✅ Barrio #1: Canopia Central
   ✅ Barrio #2: Riviera del Norte

👥 Creando usuarios...
   ✅ Admin Canopia: admin@canopia.com / admin123
   ✅ Admin Riviera: admin@riviera.com / admin123
   ✅ Workers (x3): juan.perez@canopia.com, maria.gomez@canopia.com, carlos.lopez@riviera.com / worker123
   ✅ Clientes (x3): cliente1@canopia.com, cliente2@canopia.com, cliente1@riviera.com / client123

🔐 Creando permisos...
✅ Seed completado exitosamente!
```

---

## 🎯 Quick Login en Modo Desarrollo

Cuando ejecutes el frontend en **modo desarrollo** (`npm run dev`), verás botones de "Quick Login" en la página de login:

- **👨‍💼 Admin** → Login instantáneo como administrador
- **👷 Worker** → Login instantáneo como trabajador  
- **🏠 Cliente** → Login instantáneo como cliente

Estos botones **solo aparecen en desarrollo** y se ocultan automáticamente en producción.

---

## ⚠️ Resetear Base de Datos

Si necesitas resetear la base de datos:

```bash
# Opción 1: Borrar el archivo de la DB
rm backend/visiter.db

# Opción 2: Borrar las tablas desde Python
# (El seed detecta si ya hay datos y cancela la ejecución)
```

Luego vuelve a ejecutar:
```bash
uv run seed.py
```

---

## 🔐 Permisos por Rol

### ADMIN
- ✅ Acceso total a todos los módulos
- ✅ CRUD completo: Barrios, Usuarios, Propiedades, Visitas, Tareas, Permisos

### WORKER
- ✅ **Visitas**: Leer, Actualizar
- ✅ **Tareas**: Leer, Crear, Actualizar
- ✅ **Propiedades**: Solo Leer
- ❌ Sin acceso a: Barrios, Usuarios, Permisos

### CLIENT
- ✅ **Visitas**: Leer (solo las propias)
- ✅ **Propiedades**: Leer (solo las propias)
- ❌ Sin acceso a: Tareas, Barrios, Usuarios, Permisos

---

## 📊 Datos Creados por el Seed

El seed crea:
- **2 Barrios** (Canopia Central, Riviera del Norte)
- **8 Usuarios** (2 admins, 3 workers, 3 clientes)
- **Permisos** configurados para cada rol en cada barrio
- **Propiedades** (lotes) de ejemplo
- **Visitas** programadas
- **Tareas** asignadas

---

## 💡 Uso Recomendado

1. **Primera vez**: Ejecuta el seed para crear datos de prueba
2. **Desarrollo**: Usa los botones de Quick Login para probar cada rol
3. **Testing**: Verifica que los permisos funcionen correctamente
4. **Reset**: Si necesitas datos limpios, borra la DB y vuelve a ejecutar el seed

---

## 🔗 Archivos Relacionados

- **Backend**: `backend/seed.py`
- **Frontend**: `frontend/src/app/login/page.js` (Quick Login buttons)
- **Auth Service**: `frontend/src/services/authService.js`
- **Auth Context**: `frontend/src/context/AuthContext.js`

---

**Los usuarios del seed están listos para usar. ¡Solo ejecuta el seed y empieza a probar! 🚀**
