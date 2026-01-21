import axios from 'axios';
import logger from '@/utils/logger';

// Base URL del backend
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// Crear instancia de axios
const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Interceptor para agregar el token JWT a todas las peticiones
api.interceptors.request.use(
    (config) => {
        logger.debug('🔵 API Request:', {
            method: config.method?.toUpperCase(),
            url: config.url,
            baseURL: config.baseURL,
            fullURL: `${config.baseURL}${config.url}`,
            headers: config.headers,
            data: config.data
        });

        // Si es FormData, eliminar el Content-Type para que axios lo configure automáticamente
        if (config.data instanceof FormData) {
            delete config.headers['Content-Type'];
        }

        // Obtener token del localStorage solo en el cliente
        if (typeof window !== 'undefined') {
            const token = localStorage.getItem('access_token');
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
                logger.debug('🔑 Token agregado a la petición');
            } else {
                logger.warn('⚠️ No hay token en localStorage');
            }
        }
        return config;
    },
    (error) => {
        logger.error('❌ Error en request interceptor:', error);
        return Promise.reject(error);
    }
);

// Interceptor para manejar respuestas y errores
api.interceptors.response.use(
    (response) => {
        logger.debug('✅ API Response:', {
            status: response.status,
            statusText: response.statusText,
            url: response.config.url,
            data: response.data
        });
        return response;
    },
    (error) => {
        logger.error('❌ API Error:', {
            message: error.message,
            status: error.response?.status,
            statusText: error.response?.statusText,
            url: error.config?.url,
            data: error.response?.data,
            fullError: error
        });

        // Si el token expira, limpiar localStorage y redirigir al login
        // PERO solo si NO estamos ya en /login (evita loop infinito)
        if (error.response?.status === 401) {
            logger.error('🚫 401 Unauthorized detectado');
            if (typeof window !== 'undefined') {
                const currentPath = window.location.pathname;
                const isLoginPage = currentPath === '/login';

                // Limpiar storage siempre
                localStorage.removeItem('access_token');
                localStorage.removeItem('user');

                // Solo redirigir si NO estamos en login
                if (!isLoginPage) {
                    logger.error('🚫 Sesión expirada. Redirigiendo al login...');
                    window.location.href = '/login';
                } else {
                    logger.info('ℹ️ Ya estamos en /login, no redirigir');
                }
            }
        }
        return Promise.reject(error);
    }
);

export default api;
