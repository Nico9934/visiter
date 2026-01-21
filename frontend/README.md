# Visiter - Sistema de Gestión de Visitas

Aplicación web progresiva (PWA) para la gestión de visitas a barrios privados, construida con **Next.js 15**, **Tailwind CSS**, **Framer Motion** y **React-Toastify**.

## 🚀 Características

- ✅ **Next.js 15** con App Router
- ✅ **JavaScript** (no TypeScript)
- ✅ **Tailwind CSS** para estilos
- ✅ **Framer Motion** para animaciones suaves
- ✅ **React-Toastify** para notificaciones
- ✅ **Autenticación JWT** con contexto
- ✅ **PWA Ready** - Instalable en móviles
- ✅ **3 Roles de Usuario**: ADMIN, WORKER, CLIENT
- ✅ **Protección de Rutas** por rol
- ✅ **Hooks Personalizados** para lógica reutilizable

## 📁 Estructura del Proyecto

```
frontend/
├── public/
│   └── manifest.json          # Configuración PWA
├── src/
│   ├── app/                   # Páginas Next.js (App Router)
│   │   ├── layout.js          # Layout principal con ToastContainer
│   │   ├── page.js            # Página de inicio
│   │   ├── login/
│   │   │   └── page.js        # Página de login
│   │   └── dashboard/
│   │       ├── admin/
│   │       │   └── page.js    # Dashboard de Administrador
│   │       ├── worker/
│   │       │   └── page.js    # Dashboard de Trabajador
│   │       └── client/
│   │           └── page.js    # Dashboard de Cliente
│   ├── components/            # Componentes reutilizables
│   │   ├── Button.js          # Botón con animaciones
│   │   ├── Input.js           # Input con validación
│   │   ├── Card.js            # Card con animación
│   │   ├── TaskCard.js        # Card de tareas con fade-in
│   │   ├── ProtectedRoute.js  # HOC para proteger rutas
│   │   └── LoadingSpinner.js  # Spinner de carga
│   ├── services/              # Lógica de API
│   │   ├── api.js             # Configuración axios + interceptors
│   │   ├── authService.js     # Servicios de autenticación
│   │   ├── tasksService.js    # Servicios de tareas
│   │   ├── visitsService.js   # Servicios de visitas
│   │   └── neighborhoodsService.js
│   ├── context/
│   │   └── AuthContext.js     # Contexto de autenticación
│   └── hooks/
│       ├── useAuth.js         # Hook de autenticación
│       ├── useTasks.js        # Hook de tareas
│       └── useVisits.js       # Hook de visitas
├── .env.local                 # Variables de entorno
├── package.json
└── README.md
```

## 🛠️ Instalación y Configuración

### 1. Instalar dependencias

Las dependencias ya están instaladas. Si necesitas reinstalar:

```bash
npm install
```

### 2. Variables de entorno

El archivo `.env.local` ya está configurado con:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### 3. Iniciar el servidor de desarrollo

```bash
npm run dev
```

La aplicación estará disponible en **http://localhost:3000**

## 🔐 Sistema de Autenticación

### AuthContext

El contexto de autenticación maneja:
- Login con JWT
- Almacenamiento del token en `localStorage`
- Estado del usuario autenticado
- Redirección automática según rol
- Logout

### Uso en componentes

```javascript
import useAuth from '@/hooks/useAuth';

function MiComponente() {
  const { user, login, logout, hasRole } = useAuth();

  // Verificar si es admin
  if (hasRole('ADMIN')) {
    // Lógica para admin
  }
}
```

## 🎨 Roles y Vistas

### ADMIN
- Lista de barrios
- Gestión de visitas
- Estadísticas generales
- CRUD completo

### WORKER (Trabajador)
- Hoja de ruta diaria
- Lista de tareas asignadas
- Subir fotos de tareas
- Marcar tareas como completadas

### CLIENT
- Ver próximas visitas
- Historial de visitas
- Solicitar visita extra
- Información de trabajadores asignados

## 🎯 Componentes Principales

### Button.js
Botón con animaciones de Framer Motion y múltiples variantes:

```javascript
<Button variant="primary" size="lg" onClick={handleClick}>
  Guardar
</Button>
```

Variantes: `primary`, `secondary`, `success`, `danger`, `outline`

### TaskCard.js
Card de tareas con efecto fade-in:

```javascript
<TaskCard task={task} index={0} onClick={() => handleTaskClick(task.id)} />
```

### ProtectedRoute.js
Protección de rutas por rol:

```javascript
<ProtectedRoute allowedRoles={['ADMIN']}>
  <AdminContent />
</ProtectedRoute>
```

## 🌐 Servicios API

Todos los servicios usan la instancia configurada de axios con:
- Interceptor para agregar JWT automáticamente
- Manejo de errores 401 (redirección a login)
- Base URL configurable

### Ejemplo de uso

```javascript
import tasksService from '@/services/tasksService';

const tasks = await tasksService.getAllTasks();
const task = await tasksService.createTask(data);
```

## 📱 PWA - Progressive Web App

### Configuración

El archivo `manifest.json` está configurado para permitir:
- Instalación en dispositivos móviles
- Modo standalone (sin barra de navegador)
- Íconos para Android/iOS
- Tema color azul (#2563eb)

### Instalación en Móvil

1. Abre la app en Chrome/Safari
2. Ve al menú
3. Selecciona "Agregar a pantalla de inicio"
4. La app se instalará como una aplicación nativa

### Generación de Íconos

Para generar los íconos PWA (192x192 y 512x512), usa:
- [RealFaviconGenerator](https://realfavicongenerator.net/)
- [PWABuilder Image Generator](https://www.pwabuilder.com/imageGenerator)

Guarda los íconos en `/public/`:
- `icon-192x192.png`
- `icon-512x512.png`

## 🎬 Animaciones con Framer Motion

### Page Transitions

El proyecto usa `<AnimatePresence>` para transiciones suaves entre páginas.

### Ejemplos de animaciones

```javascript
// Fade in
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.3 }}
>
  Contenido
</motion.div>

// Hover effect
<motion.button
  whileHover={{ scale: 1.02 }}
  whileTap={{ scale: 0.98 }}
>
  Click
</motion.button>
```

## 🔧 CORS - Configuración Backend

El backend ya tiene CORS configurado para permitir todas las origins. En producción, actualiza esto en `backend/app/main.py`:

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Cambia a tu dominio en producción
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

## 📝 Scripts Disponibles

```bash
# Desarrollo
npm run dev

# Build para producción
npm run build

# Iniciar en producción
npm start

# Linter
npm run lint
```

## 🐛 Troubleshooting

### Problema: "Module not found"
```bash
# Reinstalar dependencias
rm -rf node_modules package-lock.json
npm install
```

### Problema: CORS
Asegúrate de que el backend esté corriendo en el puerto 8000 y que tenga CORS configurado.

### Problema: Token no se guarda
Verifica que `localStorage` esté disponible (solo funciona en el cliente, no en SSR).

## 🚀 Deploy en Vercel

1. Conecta tu repositorio en Vercel
2. Configura la variable de entorno:
   - `NEXT_PUBLIC_API_URL` = URL de tu backend en producción
3. Deploy automático

---

**Desarrollado con ❤️ para Canopia**
