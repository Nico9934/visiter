# ☁️ Integración Cloudinary - Resumen Completo

## 📋 Cambios Implementados

### Backend

#### 1. **Configuración de Variables de Entorno**
- ✅ Añadidas 3 nuevas variables en `backend/app/database.py`:
  ```python
  CLOUDINARY_CLOUD_NAME: str = ""
  CLOUDINARY_API_KEY: str = ""
  CLOUDINARY_API_SECRET: str = ""
  ```

- ✅ Actualizado `backend/.env.example` con sección Cloudinary

#### 2. **Dependencias**
- ✅ Añadido `cloudinary>=1.41.0` a `backend/pyproject.toml`
- ✅ Ejecutar: `cd backend && uv sync` para instalar

#### 3. **Nuevo Router Cloudinary** (`backend/app/routes/cloudinary.py`)

**Endpoints creados:**

```python
POST /cloudinary/signature
```
- Genera signature para uploads seguros
- Retorna: signature, timestamp, cloud_name, api_key, folder
- Requiere autenticación (token JWT)

```python
DELETE /cloudinary/delete/{public_id}
```
- Elimina una imagen de Cloudinary
- Ejemplo: `/cloudinary/delete/visiter/tasks/abc123`
- Requiere autenticación (token JWT)

#### 4. **Registro del Router**
- ✅ Importado en `backend/app/main.py`
- ✅ Registrado con `app.include_router(cloudinary.router)`

---

### Frontend

#### 1. **Configuración de Variables de Entorno**
- ✅ Creado `frontend/.env.local.example` con:
  ```bash
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
  NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=your_upload_preset
  ```

#### 2. **Dependencias**
- ✅ Añadido `next-cloudinary ^6.17.0` a `frontend/package.json`
- ✅ Ejecutar: `cd frontend && npm install` para instalar

#### 3. **Actualizado TaskModal** (`frontend/src/components/TaskModal.js`)

**Cambios principales:**

1. **Import del Widget:**
   ```javascript
   import { CldUploadWidget } from 'next-cloudinary';
   ```

2. **Reemplazado input manual de URL por Cloudinary Upload Widget:**
   - Botón de upload con diseño profesional
   - Preview automático de imagen subida
   - Botón para eliminar foto
   - Botón para ver en pantalla completa

3. **Configuración del Widget:**
   ```javascript
   <CldUploadWidget
     uploadPreset={process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET}
     options={{
       folder: 'visiter/tasks',
       sources: ['local', 'camera'],
       multiple: false,
       maxFileSize: 5000000, // 5MB
       clientAllowedFormats: ['jpg', 'jpeg', 'png', 'webp'],
       language: 'es',
     }}
     onSuccess={(result) => {
       setFormData(prev => ({
         ...prev,
         photo_url: result.info.secure_url
       }));
     }}
   >
   ```

4. **UI Mejorada:**
   - Área de upload con borde punteado (dashed border)
   - Preview de imagen con overlay para eliminar
   - Botón "Ver en Pantalla Completa" para imagenes subidas

#### 4. **Nuevo Icono Upload** (`frontend/src/components/Icons.jsx`)
- ✅ Añadido icono SVG `Icons.Upload`

---

## 📂 Estructura de Archivos Cloudinary

Las imágenes se guardan en:
```
cloudinary://visiter/tasks/
  ├── {unique_id_1}.jpg
  ├── {unique_id_2}.png
  └── ...
```

**Ejemplo de URL generada:**
```
https://res.cloudinary.com/tu_cloud_name/image/upload/v1234567890/visiter/tasks/abcd1234efgh5678.jpg
```

---

## 🔐 Seguridad

### ✅ Configuración Correcta

**Backend (Privado):**
- `CLOUDINARY_API_SECRET` → Solo en backend/.env
- Nunca expuesto al frontend
- Usado para generar signatures y eliminar imágenes

**Frontend (Público):**
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` → Público (seguro)
- `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` → Debe ser UNSIGNED
- Solo permite uploads, no puede eliminar ni modificar

### ⚠️ IMPORTANTE: Upload Preset UNSIGNED

Para que el widget funcione desde el navegador:

1. Ve a: https://cloudinary.com/console/settings/upload
2. Crea un nuevo Upload Preset
3. **Signing Mode: UNSIGNED** ⚠️
4. Configura restricciones:
   - Folder: `visiter/tasks`
   - Formats: jpg, jpeg, png, webp
   - Max size: 5MB

---

## 🚀 Flujo Completo de Upload

### 1. Usuario abre TaskModal

### 2. Click en "Subir Foto"
- Se abre el widget de Cloudinary
- Widget cargado desde CDN de Cloudinary

### 3. Usuario selecciona imagen
- Desde archivos locales
- Desde cámara (móvil)

### 4. Upload automático a Cloudinary
- Imagen se sube directamente a Cloudinary
- No pasa por tu servidor (ahorra ancho de banda)
- Cloudinary genera URL optimizada con CDN

### 5. Callback onSuccess
```javascript
onSuccess={(result) => {
  setFormData(prev => ({
    ...prev,
    photo_url: result.info.secure_url
  }));
}}
```

### 6. Preview en TaskModal
- Muestra imagen con `<img src={formData.photo_url} />`
- Opciones: Cambiar, Eliminar, Ver pantalla completa

### 7. Usuario guarda la tarea
- `photo_url` se envía al backend
- Backend guarda URL en base de datos (campo `photo_url`)

### 8. Visualización en tabla de tareas
- Imagen cargada desde CDN de Cloudinary
- Carga rápida gracias a optimización automática

---

## 📊 Ventajas de Cloudinary

### ✅ Rendimiento
- CDN global (entrega ultra-rápida)
- Compresión automática de imágenes
- Lazy loading compatible

### ✅ Escalabilidad
- Sin límite de almacenamiento (plan pagado)
- No consume recursos de tu servidor
- Manejo de millones de imágenes

### ✅ Transformaciones
- Resize automático
- Conversión de formatos (WebP, AVIF)
- Aplicar filtros y efectos
- Generar thumbnails

### ✅ Seguridad
- URLs firmadas (signed URLs)
- Control de acceso
- Upload presets con restricciones
- Backup automático

### ✅ Desarrollador-Friendly
- API simple y bien documentada
- SDKs para múltiples lenguajes
- Widget drop-in (plug and play)
- Dashboard con métricas

---

## 🧪 Testing

### Probar Upload:

1. Inicia backend: `cd backend && uv run uvicorn app.main:app --reload`
2. Inicia frontend: `cd frontend && npm run dev`
3. Ve a Tareas → Crear Tarea
4. Click en "Subir Foto"
5. Selecciona una imagen
6. Verifica que aparezca el preview
7. Guarda la tarea
8. Verifica que la imagen se vea en la tabla

### Probar Eliminación:

```bash
curl -X DELETE "http://localhost:8000/cloudinary/delete/visiter/tasks/abc123" \
  -H "Authorization: Bearer {tu_token_jwt}"
```

---

## 📚 Archivos de Documentación Creados

1. **CLOUDINARY_SETUP.md** - Guía completa con ejemplos
2. **CLOUDINARY_QUICKSTART.txt** - Pasos rápidos para configurar
3. Este archivo (resumen técnico)

---

## ✅ Checklist de Configuración

### Backend
- [ ] Crear `backend/.env` desde `backend/.env.example`
- [ ] Completar `CLOUDINARY_CLOUD_NAME`
- [ ] Completar `CLOUDINARY_API_KEY`
- [ ] Completar `CLOUDINARY_API_SECRET`
- [ ] Ejecutar `uv sync` para instalar cloudinary

### Frontend
- [ ] Crear `frontend/.env.local` desde `frontend/.env.local.example`
- [ ] Completar `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
- [ ] Completar `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`
- [ ] Ejecutar `npm install` para instalar next-cloudinary

### Cloudinary Dashboard
- [ ] Crear Upload Preset con nombre `visiter_unsigned`
- [ ] Configurar Signing Mode: **UNSIGNED**
- [ ] Configurar Folder: `visiter/tasks`
- [ ] Configurar Allowed formats: jpg, jpeg, png, webp
- [ ] Configurar Max file size: 5000000 (5MB)

### Testing
- [ ] Reiniciar backend (para cargar nuevas variables)
- [ ] Reiniciar frontend (para cargar nuevas variables)
- [ ] Crear una tarea y subir imagen
- [ ] Verificar que la imagen se guarde en Cloudinary
- [ ] Verificar que la imagen se vea en la tabla

---

## 🔍 Troubleshooting Común

### "Upload preset not found"
**Causa:** El nombre del preset no coincide  
**Solución:** Verifica que `.env.local` tenga el nombre exacto del preset creado

### "Invalid signature"
**Causa:** El preset está en modo "signed"  
**Solución:** Cambia a modo "unsigned" en Cloudinary dashboard

### Widget no se abre
**Causa:** Variables de entorno no cargadas  
**Solución:** Reinicia el servidor de Next.js (`npm run dev`)

### Imágenes no se cargan
**Causa:** CORS o URL incorrecta  
**Solución:** Verifica que `CLOUDINARY_CLOUD_NAME` esté bien escrito

---

## 🎯 Próximos Pasos (Opcional)

### 1. Múltiples Imágenes por Tarea
Cambiar `photo_url` (string) a `photos` (array de URLs):

```python
# backend/app/models.py
photos = Column(JSON, nullable=True)  # En lugar de photo_url
```

```javascript
// frontend TaskModal
options={{
  multiple: true,  // Permitir múltiples uploads
  maxFiles: 5
}}
```

### 2. Transformaciones de Imagen
Generar thumbnails automáticamente:

```javascript
import { CldImage } from 'next-cloudinary';

<CldImage
  src={publicId}
  width={300}
  height={200}
  crop="fill"
  quality="auto"
  format="webp"
/>
```

### 3. Eliminación Automática
Cuando se elimine una tarea, eliminar también la imagen:

```python
# backend/app/routes/tasks.py
@router.delete("/{task_id}")
async def delete_task(task_id: int, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    
    # Eliminar imagen de Cloudinary
    if task.photo_url:
        public_id = extract_public_id(task.photo_url)
        cloudinary.uploader.destroy(public_id)
    
    db.delete(task)
    db.commit()
```

### 4. Upload Desde Móvil
Ya configurado! El widget de Cloudinary detecta automáticamente si está en móvil y ofrece la opción de tomar foto con la cámara.

---

## 📞 Soporte

- [Cloudinary Docs](https://cloudinary.com/documentation)
- [Next Cloudinary Docs](https://next.cloudinary.dev/)
- [Upload Widget Reference](https://cloudinary.com/documentation/upload_widget_reference)

---

**¡Integración completada! 🎉**
