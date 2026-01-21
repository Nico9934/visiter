import api from './api';
import logger from '@/utils/logger';

const propertiesService = {
    // Obtener todas las propiedades
    async getAllProperties() {
        const response = await api.get('/properties');
        return response.data;
    },

    // Obtener propiedad por ID
    async getPropertyById(id) {
        const response = await api.get(`/properties/${id}`);
        return response.data;
    },

    // Crear nueva propiedad
    async createProperty(propertyData) {
        const response = await api.post('/properties', propertyData);
        return response.data;
    },

    // Actualizar propiedad
    async updateProperty(id, propertyData) {
        const response = await api.put(`/properties/${id}`, propertyData);
        return response.data;
    },

    // Eliminar propiedad
    async deleteProperty(id) {
        const response = await api.delete(`/properties/${id}`);
        return response.data;
    },
};

export default propertiesService;
