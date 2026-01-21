# 🚀 Deployment Guide - Render.com

Esta guía te ayudará a desplegar tu aplicación Visiter en Render.com (tier gratuito).

## 📋 Prerequisitos

- Cuenta en [Render.com](https://render.com)
- Cuenta en [Cloudinary](https://cloudinary.com)
- Repositorio en GitHub con tu código
- SECRET_KEY generado (ver abajo)

---

## 🔐 Paso 1: Generar SECRET_KEY

**IMPORTANTE:** Antes de desplegar, genera un SECRET_KEY seguro:

```bash
cd backend
python generate_secret_key.py
```

Copia el resultado, lo necesitarás más adelante.

---

## 🗄️ Paso 2: Desplegar Base de Datos (PostgreSQL)

1. En Render Dashboard, clic en **"New +"** → **"PostgreSQL"**
2. Configuración:
   - **Name:** `visiter-db`
   - **Database:** `visiter`
   - **User:** (auto-generado)
   - **Region:** Elige la más cercana
   - **Plan:** Free
3. Clic en **"Create Database"**
4. **Guarda la "Internal Database URL"** - la necesitarás para el backend

---

## 🔧 Paso 3: Desplegar Backend (FastAPI)

### 3.1 Crear Web Service

1. En Render Dashboard, clic en **"New +"** → **"Web Service"**
2. Conecta tu repositorio de GitHub
3. Configuración:
   - **Name:** `visiter-backend`
   - **Region:** Mismo que la base de datos
   - **Branch:** `main`
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:**
     ```bash
     pip install -r requirements.txt
     ```
   - **Start Command:**
     ```bash
     uvicorn app.main:app --host 0.0.0.0 --port $PORT
     ```

### 3.2 Configurar Variables de Entorno

En la sección **"Environment Variables"**, agrega:

```bash
# Application
APP_NAME=Visiter
ENVIRONMENT=production
DEBUG=false

# Database (usar la Internal URL de tu PostgreSQL)
DATABASE_URL=postgresql://user:password@host/visiter

# JWT Security (usar el SECRET_KEY que generaste)
SECRET_KEY=tu_secret_key_generado_aqui
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7

# Password Policy
PASSWORD_MIN_LENGTH=8
PASSWORD_REQUIRE_UPPERCASE=true
PASSWORD_REQUIRE_NUMBERS=true
PASSWORD_REQUIRE_SPECIAL=false

# CORS (actualizar después de desplegar frontend)
CORS_ORIGINS=https://tu-frontend.onrender.com

# Cloudinary (de tu cuenta Cloudinary)
CLOUDINARY_CLOUD_NAME=tu_cloud_name
CLOUDINARY_API_KEY=tu_api_key
CLOUDINARY_API_SECRET=tu_api_secret
CLOUDINARY_MAX_FILE_SIZE=5242880
CLOUDINARY_ALLOWED_FORMATS=jpg,jpeg,png,gif,webp

# Database Management
RESET_DB=false
SEED_DB=false

# Rate Limiting
RATE_LIMIT_ENABLED=true
RATE_LIMIT_PER_MINUTE=60
RATE_LIMIT_LOGIN_PER_MINUTE=5

# Logging
LOG_LEVEL=INFO
LOG_FILE=app.log
```

### 3.3 Desplegar

1. Clic en **"Create Web Service"**
2. Render comenzará a construir y desplegar
3. Una vez completado, copia la URL del backend (ej: `https://visiter-backend.onrender.com`)

### 3.4 Inicializar Base de Datos (Primera vez)

Para cargar los datos iniciales la primera vez:

1. Ve a la pestaña **"Shell"** en tu servicio backend
2. Ejecuta:
   ```bash
   python -c "from seed import seed_db; seed_db()"
   ```

O temporalmente configura estas variables y redeploya:
```bash
RESET_DB=true
SEED_DB=true
```

**⚠️ IMPORTANTE:** Después de cargar los datos, vuelve a poner:
```bash
RESET_DB=false
SEED_DB=false
```

---

## 🎨 Paso 4: Desplegar Frontend (Next.js)

### 4.1 Crear Static Site

1. En Render Dashboard, clic en **"New +"** → **"Static Site"**
2. Conecta tu repositorio de GitHub
3. Configuración:
   - **Name:** `visiter-frontend`
   - **Branch:** `main`
   - **Root Directory:** `frontend`
   - **Build Command:**
     ```bash
     npm install && npm run build
     ```
   - **Publish Directory:** `.next`

### 4.2 Configurar Variables de Entorno

```bash
NEXT_PUBLIC_API_URL=https://tu-backend.onrender.com
```

### 4.3 Desplegar

1. Clic en **"Create Static Site"**
2. Copia la URL del frontend (ej: `https://visiter-frontend.onrender.com`)

### 4.4 Actualizar CORS en Backend

1. Ve al backend en Render
2. Actualiza la variable `CORS_ORIGINS` con la URL del frontend:
   ```bash
   CORS_ORIGINS=https://visiter-frontend.onrender.com
   ```
3. El backend se redesplegarà automáticamente

---

## ✅ Paso 5: Verificación

### 5.1 Verificar Backend

Visita: `https://tu-backend.onrender.com/docs`

Deberías ver la documentación Swagger de FastAPI.

### 5.2 Verificar Health Check

Visita: `https://tu-backend.onrender.com/health`

Deberías ver:
```json
{
  "status": "healthy",
  "environment": "production",
  "app_name": "Visiter",
  "debug": false
}
```

### 5.3 Verificar Frontend

Visita: `https://tu-frontend.onrender.com`

Deberías ver la página de login.

### 5.4 Probar Login

Usuario por defecto (si ejecutaste seed):
- **Email:** `admin@admin.com`
- **Password:** `admin123`

---

## 🔒 Paso 6: Seguridad Post-Deployment

### 6.1 Cambiar Contraseña del Admin

1. Inicia sesión con `admin@admin.com`
2. Ve a la configuración de usuario
3. Cambia la contraseña inmediatamente

### 6.2 Verificar Variables de Entorno

Asegúrate de que:
- [ ] `SECRET_KEY` es único y fuerte (32+ caracteres)
- [ ] `DEBUG=false`
- [ ] `ENVIRONMENT=production`
- [ ] `RESET_DB=false`
- [ ] `SEED_DB=false`
- [ ] `CORS_ORIGINS` contiene solo tu frontend URL
- [ ] Credenciales de Cloudinary son correctas

---

## 🐛 Troubleshooting

### Backend no se conecta a la base de datos

- Verifica que `DATABASE_URL` use la **Internal Database URL** de Render
- Formato: `postgresql://user:password@hostname/database`

### CORS errors en el frontend

- Asegúrate que `CORS_ORIGINS` en el backend incluye la URL exacta del frontend
- Incluye `https://` en la URL

### Imágenes no se suben

- Verifica credenciales de Cloudinary en variables de entorno
- Revisa los logs del backend para errores

### El frontend no puede hacer requests al backend

- Verifica que `NEXT_PUBLIC_API_URL` apunte al backend correcto
- Asegúrate de incluir `https://`

### "Could not validate credentials"

- El `SECRET_KEY` debe ser el mismo siempre
- Si cambias el `SECRET_KEY`, todos los tokens existentes se invalidan

---

## 📊 Monitoreo

### Logs del Backend

1. Ve a tu servicio backend en Render
2. Clic en **"Logs"**
3. Aquí verás todas las peticiones y errores

### Logs del Frontend

1. Ve a tu static site en Render
2. Clic en **"Logs"**
3. Verás los logs de build y deploy

---

## 💰 Tier Gratuito - Limitaciones

### Render Free Tier

- Backend se "duerme" después de 15 minutos de inactividad
- Primera petición después de dormir tarda ~30 segundos
- 750 horas/mes de runtime
- Base de datos: 90 días de data retention

### Cloudinary Free Tier

- 25 créditos/mes
- 25GB storage
- 25GB bandwidth

---

## 🔄 Actualizaciones

### Redesplegar después de cambios

1. Haz push a tu rama `main` en GitHub
2. Render automáticamente detecta cambios y redespliega
3. Puedes ver el progreso en la pestaña "Events"

### Manual Redeploy

1. Ve al servicio en Render
2. Clic en **"Manual Deploy"** → **"Deploy latest commit"**

---

## 📚 Recursos Adicionales

- [Render Docs](https://render.com/docs)
- [FastAPI Deployment](https://fastapi.tiangolo.com/deployment/)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [Cloudinary Docs](https://cloudinary.com/documentation)

---

## 🆘 Soporte

Si encuentras problemas:

1. Revisa los logs en Render
2. Verifica todas las variables de entorno
3. Comprueba el health check endpoint
4. Revisa la documentación de Render

---

**¡Listo! Tu aplicación Visiter debería estar funcionando en producción.** 🎉
