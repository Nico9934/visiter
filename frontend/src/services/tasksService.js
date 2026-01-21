import api from './api';
import logger from '@/utils/logger';

const tasksService = {
    // Obtener todas las tareas
    async getAllTasks() {
        const response = await api.get('/tasks/');
        return response.data;
    },

    // Obtener tarea por ID
    async getTaskById(id) {
        const response = await api.get(`/tasks/${id}`);
        return response.data;
    },

    // Crear nueva tarea
    async createTask(taskData) {
        const response = await api.post('/tasks', taskData);
        return response.data;
    },

    // Actualizar tarea
    async updateTask(id, taskData) {
        const response = await api.patch(`/tasks/${id}`, taskData);
        return response.data;
    },

    // Eliminar tarea
    async deleteTask(id) {
        const response = await api.delete(`/tasks/${id}`);
        return response.data;
    },

    // Crear tarea extra (solo clientes)
    async createExtraTask(taskData) {
        const response = await api.post('/tasks/extra', taskData);
        return response.data;
    },

    // Obtener tareas por visita
    async getTasksByVisit(visitId) {
        const response = await api.get(`/tasks/visit/${visitId}`);
        return response.data;
    },

    // Obtener tareas pendientes de aprobación
    async getPendingTasks() {
        const response = await api.get('/tasks/pending');
        return response.data;
    },

    // Aprobar tarea (admin)
    async approveTask(id, cost = null) {
        const params = cost !== null ? { cost } : {};
        const response = await api.put(`/tasks/${id}/approve`, null, { params });
        return response.data;
    },

    // Rechazar tarea (admin)
    async rejectTask(id) {
        const response = await api.put(`/tasks/${id}/reject`);
        return response.data;
    },

    // Completar tarea (worker)
    async completeTask(id) {
        const response = await api.put(`/tasks/${id}/complete`);
        return response.data;
    },
};

export default tasksService;
