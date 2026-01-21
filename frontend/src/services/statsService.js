import api from './api';

const statsService = {
    // Resumen general
    async getOverview() {
        const response = await api.get('/stats/overview');
        return response.data;
    },

    // Estadísticas de trabajadores
    async getWorkerStats(limit = 10) {
        const response = await api.get('/stats/workers', {
            params: { limit }
        });
        return response.data;
    },

    // Estadísticas de clientes
    async getClientStats(limit = 10) {
        const response = await api.get('/stats/clients', {
            params: { limit }
        });
        return response.data;
    },

    // Estadísticas de costos de tareas
    async getTaskCostStats() {
        const response = await api.get('/stats/tasks/costs');
        return response.data;
    },

    // Estadísticas por barrio
    async getNeighborhoodStats(limit = 10) {
        const response = await api.get('/stats/neighborhoods', {
            params: { limit }
        });
        return response.data;
    },

    // Actividad reciente
    async getRecentActivity(days = 7, limit = 20) {
        const response = await api.get('/stats/recent-activity', {
            params: { days, limit }
        });
        return response.data;
    }
};

export default statsService;
