import api from './api';
import logger from '@/utils/logger';

const authService = {
    // Login
    async login(email, password) {
        try {
            const formData = new URLSearchParams();
            formData.append('username', email);
            formData.append('password', password);

            const response = await api.post('/auth/login', formData, {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
            });

            if (response.data.access_token) {
                localStorage.setItem('access_token', response.data.access_token);
                return response.data;
            }
            return null;
        } catch (error) {
            throw error;
        }
    },

    // Obtener información del usuario actual
    async getCurrentUser() {
        try {
            const response = await api.get('/auth/me');
            if (response.data) {
                localStorage.setItem('user', JSON.stringify(response.data));
            }
            return response.data;
        } catch (error) {
            throw error;
        }
    },

    // Logout
    logout() {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
    },

    // Verificar si está autenticado
    isAuthenticated() {
        return !!localStorage.getItem('access_token');
    },

    // Obtener token
    getToken() {
        return localStorage.getItem('access_token');
    },

    // Obtener usuario del localStorage
    getUser() {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    },
};

export default authService;
