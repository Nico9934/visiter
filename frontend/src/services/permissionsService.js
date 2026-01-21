import api from './api';

const permissionsService = {
    // Obtener todos los permisos
    async getAllPermissions() {
        const response = await api.get('/permissions');
        return response.data;
    },

    // Obtener permiso por ID
    async getPermissionById(id) {
        const response = await api.get(`/permissions/${id}`);
        return response.data;
    },

    // Crear nuevo permiso
    async createPermission(permissionData) {
        const response = await api.post('/permissions', permissionData);
        return response.data;
    },

    // Actualizar permiso
    async updatePermission(id, permissionData) {
        const response = await api.put(`/permissions/${id}`, permissionData);
        return response.data;
    },

    // Eliminar permiso
    async deletePermission(id) {
        const response = await api.delete(`/permissions/${id}`);
        return response.data;
    },

    // Sembrar permisos por defecto para un vecindario
    async seedPermissions(neighborhoodId) {
        const response = await api.post('/permissions/seed', { neighborhood_id: neighborhoodId });
        return response.data;
    },
};

export default permissionsService;
