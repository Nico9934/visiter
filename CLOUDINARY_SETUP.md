# Configuración de Cloudinary

Este proyecto utiliza Cloudinary para el almacenamiento y gestión de imágenes.

## 🔧 Configuración Backend

### 1. Obtener Credenciales de Cloudinary

1. Accede a tu [Dashboard de Cloudinary](https://cloudinary.com/console)
2. Copia los siguientes valores:
   - **Cloud Name**
   - **API Key**
   - **API Secret**

### 2. Configurar Variables de Entorno

Crea un archivo `.env` en la carpeta `backend/` basándote en `.env.example`:

```bash
# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=tu_cloud_name_aqui
CLOUDINARY_API_KEY=tu_api_key_aqui
CLOUDINARY_API_SECRET=tu_api_secret_aqui
```

### 3. Instalar Dependencias

```bash
cd backend
uv sync
```

El paquete `cloudinary>=1.41.0` ya está incluido en las dependencias.

### 4. Endpoints Disponibles

- **POST `/cloudinary/signature`**: Genera una signature para uploads seguros desde el frontend
- **DELETE `/cloudinary/delete/{public_id}`**: Elimina una imagen de Cloudinary

## 🎨 Configuración Frontend

### 1. Crear Upload Preset en Cloudinary

**IMPORTANTE**: Para que el widget funcione desde el navegador, necesitas crear un "Upload Preset" **UNSIGNED**.

1. Ve a **Settings** → **Upload** en tu [Dashboard de Cloudinary](https://cloudinary.com/console/settings/upload)
2. Scroll hasta **Upload presets**
3. Click en **Add upload preset**
4. Configura:
   - **Preset name**: `visiter_unsigned` (o el nombre que prefieras)
   - **Signing Mode**: Selecciona **Unsigned** ⚠️
   - **Folder**: `visiter/tasks` (opcional pero recomendado)
   - **Allowed formats**: jpg, jpeg, png, webp
   - **Max file size**: 5000000 (5MB)
5. Guarda el preset

### 2. Configurar Variables de Entorno

Crea un archivo `.env.local` en la carpeta `frontend/` basándote en `.env.local.example`:

```bash
# Cloudinary Configuration
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=tu_cloud_name_aqui
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=visiter_unsigned
```

⚠️ **Nota**: El `CLOUD_NAME` es público y seguro compartir. El `UPLOAD_PRESET` debe ser "unsigned" para permitir uploads desde el cliente.

### 3. Instalar Dependencias

```bash
cd frontend
npm install
```

El paquete `next-cloudinary` ya está incluido en las dependencias.

## 📸 Uso en la Aplicación

### En el TaskModal

Cuando crees o edites una tarea:

1. Click en **"Subir Foto"** para abrir el widget de Cloudinary
2. Selecciona una foto desde:
   - Archivos locales
   - Cámara del dispositivo
3. La foto se subirá automáticamente a Cloudinary
4. La URL segura (`secure_url`) se guardará en el campo `photo_url` de la tarea
5. Verás un preview de la imagen con opciones para:
   - Cambiar la foto
   - Eliminar la foto
   - Ver en pantalla completa

### Características

- ✅ Uploads desde navegador sin exponer credenciales sensibles
- ✅ Preview en tiempo real de las imágenes
- ✅ Compresión automática de imágenes
- ✅ URLs optimizadas con CDN global
- ✅ Soporte para múltiples formatos (jpg, png, webp)
- ✅ Límite de tamaño de archivo (5MB)
- ✅ Interfaz en español

## 🔒 Seguridad

### Backend (Credenciales Privadas)

Las variables `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` son **PRIVADAS** y solo deben estar en el servidor backend.

**Nunca las compartas en:**
- Git/GitHub
- Frontend
- Logs públicos

### Frontend (Upload Preset Público)

El `UPLOAD_PRESET` en modo **unsigned** es seguro para uso público porque:
- Solo permite uploads (no puede eliminar o modificar imágenes existentes)
- Puedes configurar restricciones de formato y tamaño
- Puedes configurar carpetas de destino
- Las imágenes quedan en una carpeta específica (`visiter/tasks`)

## 🧹 Limpieza de Imágenes

Para eliminar imágenes de Cloudinary cuando se elimina una tarea:

```javascript
// Desde el backend
const response = await fetch(`/cloudinary/delete/${public_id}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
});
```

El `public_id` se obtiene de la URL de Cloudinary:
```
https://res.cloudinary.com/tu_cloud/image/upload/v123456/visiter/tasks/abc123.jpg
                                                                  ^^^^^^^^^^^^^^^^
                                                                  public_id = visiter/tasks/abc123
```

## 📚 Documentación Adicional

- [Cloudinary Docs](https://cloudinary.com/documentation)
- [Next.js Cloudinary](https://next.cloudinary.dev/)
- [Upload Presets](https://cloudinary.com/documentation/upload_presets)
- [Upload Widget](https://cloudinary.com/documentation/upload_widget)

## ❓ Troubleshooting

### Error: "Upload preset not found"

**Solución**: Verifica que el nombre del preset en `.env.local` coincida exactamente con el creado en Cloudinary.

### Error: "Invalid signature"

**Solución**: El preset debe estar en modo **unsigned**. Verifica en Settings → Upload → Upload presets.

### Las imágenes no se cargan

**Solución**: 
1. Verifica que `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` esté correctamente configurado
2. Asegúrate de que el `.env.local` esté en la raíz de `frontend/`
3. Reinicia el servidor de desarrollo de Next.js

### No puedo subir ciertos formatos

**Solución**: Edita el upload preset y añade los formatos en "Allowed formats".
