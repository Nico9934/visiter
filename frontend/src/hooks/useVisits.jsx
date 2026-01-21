import { useState, useEffect } from 'react';
import visitsService from '@/services/visitsService';
import { toast } from 'react-toastify';

export function useVisits() {
    const [visits, setVisits] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchVisits = async () => {
        try {
            setLoading(true);
            const data = await visitsService.getAllVisits();
            setVisits(data);
            setError(null);
        } catch (err) {
            setError(err.message);
            toast.error('Error al cargar las visitas');
        } finally {
            setLoading(false);
        }
    };

    const fetchUpcomingVisits = async () => {
        try {
            setLoading(true);
            const data = await visitsService.getUpcomingVisits();
            setVisits(data);
            setError(null);
        } catch (err) {
            setError(err.message);
            toast.error('Error al cargar las próximas visitas');
        } finally {
            setLoading(false);
        }
    };

    const createVisit = async (visitData) => {
        try {
            const newVisit = await visitsService.createVisit(visitData);
            setVisits([...visits, newVisit]);
            toast.success('Visita creada exitosamente');
            return newVisit;
        } catch (err) {
            toast.error('Error al crear la visita');
            throw err;
        }
    };

    const updateVisit = async (id, visitData) => {
        try {
            const updatedVisit = await visitsService.updateVisit(id, visitData);
            setVisits(visits.map((visit) => (visit.id === id ? updatedVisit : visit)));
            toast.success('Visita actualizada');
            return updatedVisit;
        } catch (err) {
            toast.error('Error al actualizar la visita');
            throw err;
        }
    };

    const deleteVisit = async (id) => {
        try {
            await visitsService.deleteVisit(id);
            setVisits(visits.filter((visit) => visit.id !== id));
            toast.success('Visita eliminada');
        } catch (err) {
            toast.error('Error al eliminar la visita');
            throw err;
        }
    };

    const requestExtra = async (data) => {
        try {
            const result = await visitsService.requestExtraVisit(data);
            toast.success('Solicitud de visita extra enviada');
            await fetchVisits(); // Recargar visitas
            return result;
        } catch (err) {
            toast.error('Error al solicitar visita extra');
            throw err;
        }
    };

    // NO cargamos automáticamente - el componente debe llamar fetchVisits() cuando lo necesite

    return {
        visits,
        loading,
        error,
        fetchVisits,
        fetchUpcomingVisits,
        createVisit,
        updateVisit,
        deleteVisit,
        requestExtra,
    };
}
