import api from './api';
import logger from '@/utils/logger';

const visitsService = {
    // Obtener todas las visitas
    async getAllVisits(params = {}) {
        const response = await api.get('/visits/', { params });
        return response.data;
    },

    // Obtener visita por ID
    async getVisitById(id) {
        const response = await api.get(`/visits/${id}`);
        return response.data;
    },

    // Crear nueva visita
    async createVisit(visitData) {
        const response = await api.post('/visits', visitData);
        return response.data;
    },

    // Actualizar visita
    async updateVisit(id, visitData) {
        const response = await api.patch(`/visits/${id}`, visitData);
        return response.data;
    },

    // Eliminar visita
    async deleteVisit(id) {
        const response = await api.delete(`/visits/${id}`);
        return response.data;
    },
};

export default visitsService;
