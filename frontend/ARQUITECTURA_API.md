# 📡 Arquitectura de Comunicación Frontend-Backend

## 📋 Resumen de Cambios

### ✅ Problema Resuelto: Múltiples Requests
**Causa**: Los hooks `useTasks` y `useVisits` tenían `useEffect` que cargaban datos automáticamente cada vez que se usaban.

**Solución**: 
- Removí los `useEffect` automáticos de los hooks
- Ahora los componentes llaman explícitamente a `fetchTasks()` o `fetchVisits()` cuando los necesitan
- Esto evita cargas innecesarias y da control al componente

---

## 🏗️ Arquitectura de Capas

```
┌─────────────────────────────────────────────┐
│          COMPONENTES (Dashboard)            │
│  - admin/page.js                            │
│  - worker/page.js                           │
│  - client/page.js                           │
└─────────────────┬───────────────────────────┘
                  │ usan
┌─────────────────▼───────────────────────────┐
│          HOOKS PERSONALIZADOS               │
│  - useAuth() → AuthContext                  │
│  - useTasks() → tasksService                │
│  - useVisits() → visitsService              │
└─────────────────┬───────────────────────────┘
                  │ llaman
┌─────────────────▼───────────────────────────┐
│          SERVICIOS (API)                    │
│  - authService.js                           │
│  - tasksService.js                          │
│  - visitsService.js                         │
│  - neighborhoodsService.js                  │
└─────────────────┬───────────────────────────┘
                  │ usan
┌─────────────────▼───────────────────────────┐
│          AXIOS CONFIG (api.js)              │
│  - Interceptor Request (JWT)                │
│  - Interceptor Response (Errors)            │
│  - Base URL: http://localhost:8000          │
└─────────────────┬───────────────────────────┘
                  │ HTTP
┌─────────────────▼───────────────────────────┐
│          BACKEND (FastAPI)                  │
│          http://localhost:8000              │
└─────────────────────────────────────────────┘
```

---

## 🔧 Componentes Clave

### 1️⃣ **api.js** - Configuración Central de Axios

```javascript
// Instancia de axios con configuración base
const api = axios.create({
    baseURL: 'http://localhost:8000',
    headers: { 'Content-Type': 'application/json' }
});
```

**Interceptor de Request** (agrega JWT automáticamente):
```javascript
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});
```

**Interceptor de Response** (maneja errores 401):
```javascript
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Token expirado → Limpiar y redirigir a login
            localStorage.clear();
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);
```

---

### 2️⃣ **authService.js** - Autenticación

```javascript
async login(email, password) {
    // 1. Enviar credenciales como form-urlencoded (OAuth2)
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);

    // 2. Hacer POST a /auth/login
    const response = await api.post('/auth/login', formData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });

    // 3. Guardar token en localStorage
    localStorage.setItem('access_token', response.data.access_token);
    
    return response.data;
}
```

**Flujo de Login**:
```
Usuario ingresa email/password
    ↓
authService.login()
    ↓
POST /auth/login (form-urlencoded)
    ↓
Backend valida credenciales
    ↓
Retorna { access_token, token_type }
    ↓
Se guarda en localStorage
    ↓
Interceptor agrega token a futuras requests
```

---

### 3️⃣ **tasksService.js** - CRUD de Tareas

```javascript
// Todas las funciones usan la instancia 'api' con JWT automático

async getAllTasks() {
    const response = await api.get('/tasks');
    return response.data;
}

async createTask(taskData) {
    const response = await api.post('/tasks', taskData);
    return response.data;
}

async uploadTaskPhoto(id, formData) {
    const response = await api.post(`/tasks/${id}/upload-photo`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
}
```

---

### 4️⃣ **useTasks.js** - Hook Personalizado

**ANTES** (causaba múltiples requests):
```javascript
export function useTasks() {
    const [tasks, setTasks] = useState([]);
    
    useEffect(() => {
        fetchTasks(); // ❌ Se ejecutaba automáticamente
    }, []);
    
    return { tasks, fetchTasks };
}
```

**AHORA** (el componente tiene control):
```javascript
export function useTasks() {
    const [tasks, setTasks] = useState([]);
    
    // ✅ NO hay useEffect automático
    // El componente decide cuándo cargar
    
    return { tasks, fetchTasks };
}
```

---

### 5️⃣ **Worker Dashboard** - Uso Correcto

```javascript
export default function WorkerDashboard() {
    const { user } = useAuth();
    const { tasks, fetchDailyTasks } = useTasks();
    
    // Cargar tareas SOLO cuando el usuario está autenticado
    useEffect(() => {
        if (user) {
            fetchDailyTasks();
        }
    }, [user]); // Depende de 'user', no se ejecuta en loop
    
    return (
        // Renderizar tareas
    );
}
```

---

## 🔄 Flujo Completo de una Request

### Ejemplo: Cargar tareas del día

```
1. WorkerDashboard se monta
   ↓
2. useEffect detecta que user existe
   ↓
3. Llama a fetchDailyTasks()
   ↓
4. useTasks.fetchDailyTasks() llama a tasksService.getDailyTasks()
   ↓
5. tasksService hace: api.get('/tasks/daily')
   ↓
6. Interceptor agrega: Authorization: Bearer <token>
   ↓
7. Request sale a: http://localhost:8000/tasks/daily
   ↓
8. Backend valida JWT y retorna tareas
   ↓
9. Response llega a tasksService
   ↓
10. useTasks actualiza state: setTasks(data)
    ↓
11. WorkerDashboard re-renderiza con nuevas tareas
```

---

## 🛡️ Manejo de Errores

### En Servicios
```javascript
try {
    const response = await api.get('/tasks');
    return response.data;
} catch (error) {
    // El error ya pasó por el interceptor
    throw error; // Lo propaga al hook
}
```

### En Hooks
```javascript
const fetchTasks = async () => {
    try {
        setLoading(true);
        const data = await tasksService.getAllTasks();
        setTasks(data);
    } catch (err) {
        setError(err.message);
        toast.error('Error al cargar tareas'); // ✅ Notificación al usuario
    } finally {
        setLoading(false);
    }
};
```

### En Componentes
```javascript
const handleComplete = async (taskId) => {
    try {
        await completeTask(taskId);
        // El hook ya muestra el toast de éxito
    } catch (error) {
        // El hook ya muestra el toast de error
        console.error(error);
    }
};
```

---

## 📊 Estado Global vs Local

### Estado Global (AuthContext)
- Usuario autenticado
- Token JWT
- Rol del usuario
- Funciones: login, logout, hasRole

### Estado Local (Hooks)
- Tareas (useTasks)
- Visitas (useVisits)
- Loading/Error states

**¿Por qué no todo en Context?**
- Los datos de tareas/visitas cambian frecuentemente
- No todos los componentes necesitan acceso
- Es más eficiente mantenerlo local

---

## 🚀 Mejores Prácticas

### ✅ DO
- Cargar datos solo cuando el componente los necesita
- Usar try/catch en todos los async
- Mostrar toasts informativos al usuario
- Verificar que el usuario esté autenticado antes de hacer requests

### ❌ DON'T
- No hacer requests automáticamente en hooks
- No ignorar errores
- No hacer múltiples requests innecesarios
- No almacenar datos sensibles en localStorage (solo el token)

---

## 🔍 Debugging

### Ver requests en DevTools

1. Abre Chrome DevTools (F12)
2. Ve a la pestaña **Network**
3. Filtra por **Fetch/XHR**
4. Verás todas las requests a `localhost:8000`

### Ver qué se envía:
- **Headers** → Verifica que tenga `Authorization: Bearer ...`
- **Payload** → Datos enviados en POST/PUT
- **Response** → Datos recibidos del backend

### Logs útiles:
```javascript
// En authService
console.log('Login response:', response.data);

// En hooks
console.log('Tasks loaded:', data);

// En componentes
console.log('User:', user);
```

---

## 🔗 Endpoints Disponibles

Todos están configurados en los servicios y apuntan a `http://localhost:8000`:

| Método | Endpoint | Servicio | Descripción |
|--------|----------|----------|-------------|
| POST | `/auth/login` | authService | Login con email/password |
| GET | `/auth/me` | authService | Obtener usuario actual |
| GET | `/tasks` | tasksService | Todas las tareas |
| GET | `/tasks/daily` | tasksService | Tareas del día |
| POST | `/tasks` | tasksService | Crear tarea |
| PUT | `/tasks/{id}` | tasksService | Actualizar tarea |
| PATCH | `/tasks/{id}/complete` | tasksService | Completar tarea |
| POST | `/tasks/{id}/upload-photo` | tasksService | Subir foto |
| GET | `/visits` | visitsService | Todas las visitas |
| POST | `/visits` | visitsService | Crear visita |
| POST | `/visits/request-extra` | visitsService | Solicitar extra |
| GET | `/neighborhoods` | neighborhoodsService | Todos los barrios |

---

**¡Ahora tu aplicación hace requests de forma controlada y eficiente! 🎉**
