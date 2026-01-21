import api from './api';
import logger from '@/utils/logger';

const neighborhoodsService = {
    // Obtener todos los barrios con parámetros de búsqueda y ordenamiento
    async getAllNeighborhoods(params = {}) {
        logger.debug('🏘️ neighborhoodsService.getAllNeighborhoods() - Parámetros:', params);
        try {
            const response = await api.get('/neighborhoods', { params });
            logger.debug('🏘️ neighborhoodsService.getAllNeighborhoods() - Respuesta recibida:', response.data);
            return response.data;
        } catch (error) {
            logger.error('🏘️ neighborhoodsService.getAllNeighborhoods() - Error:', error);
            throw error;
        }
    },

    // Obtener barrio por ID
    async getNeighborhoodById(id) {
        const response = await api.get(`/neighborhoods/${id}`);
        return response.data;
    },

    // Crear nuevo barrio
    async createNeighborhood(neighborhoodData) {
        const response = await api.post('/neighborhoods', neighborhoodData);
        return response.data;
    },

    // Actualizar barrio
    async updateNeighborhood(id, neighborhoodData) {
        const response = await api.put(`/neighborhoods/${id}`, neighborhoodData);
        return response.data;
    },

    // Eliminar barrio
    async deleteNeighborhood(id) {
        const response = await api.delete(`/neighborhoods/${id}`);
        return response.data;
    },

    // Alias para compatibilidad
    async getAll(params = {}) {
        return this.getAllNeighborhoods(params);
    },
};

export default neighborhoodsService;
