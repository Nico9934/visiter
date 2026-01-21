import api from './api';
import logger from '@/utils/logger';

const usersService = {
    // Obtener todos los usuarios con filtros
    async getAllUsers(params = {}) {
        try {
            logger.debug('🔍 usersService.getAllUsers - Params recibidos:', params);
            logger.debug('📍 URL completa:', '/users/', { params });
            logger.debug('🔐 Token en localStorage:', localStorage.getItem('access_token') ? 'SÍ' : 'NO');

            const response = await api.get('/users/', { params });

            logger.debug('✅ usersService.getAllUsers - Respuesta exitosa:', response.data);
            return response.data;
        } catch (error) {
            logger.error('❌ usersService.getAllUsers - Error completo:', {
                message: error.message,
                status: error.response?.status,
                statusText: error.response?.statusText,
                data: error.response?.data,
                config: error.config
            });
            throw error;
        }
    },

    // Obtener usuario por ID
    async getUserById(id) {
        const response = await api.get(`/users/${id}`);
        return response.data;
    },

    // Crear nuevo usuario
    async createUser(userData) {
        const response = await api.post('/users', userData);
        return response.data;
    },

    // Actualizar usuario
    async updateUser(id, userData) {
        const response = await api.put(`/users/${id}`, userData);
        return response.data;
    },

    // Eliminar usuario
    async deleteUser(id) {
        const response = await api.delete(`/users/${id}`);
        return response.data;
    },

    // Cambiar contraseña propia
    async changeOwnPassword(currentPassword, newPassword) {
        const response = await api.post('/users/me/change-password', {
            current_password: currentPassword,
            new_password: newPassword
        });
        return response.data;
    },

    // Resetear contraseña de otro usuario (ADMIN)
    async resetUserPassword(userId, newPassword) {
        const response = await api.post(`/users/${userId}/reset-password`, {
            new_password: newPassword
        });
        return response.data;
    },
};

export default usersService;
