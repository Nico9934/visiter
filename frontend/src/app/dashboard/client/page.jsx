'use client';

import { motion } from 'framer-motion';
import ProtectedRoute from '@/components/ProtectedRoute';
import useAuth from '@/hooks/useAuth';
import { useVisits } from '@/hooks/useVisits';
import Button from '@/components/Button';
import Card from '@/components/Card';
import { useState, useEffect } from 'react';

export default function ClientDashboard() {
    const { user, logout } = useAuth();
    const { visits, loading, fetchUpcomingVisits, requestExtra } = useVisits();
    const [showExtraForm, setShowExtraForm] = useState(false);
    const [extraReason, setExtraReason] = useState('');

    // Cargar visitas al montar el componente (solo una vez)
    useEffect(() => {
        if (user) {
            fetchUpcomingVisits();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    const handleRequestExtra = async () => {
        if (!extraReason.trim()) {
            return;
        }

        try {
            await requestExtra({ reason: extraReason });
            setExtraReason('');
            setShowExtraForm(false);
        } catch (error) {
            console.error('Error al solicitar visita extra:', error);
        }
    };

    return (
        <ProtectedRoute allowedRoles={['CLIENT']}>
            <div className="min-h-screen bg-gray-50">
                {/* Header */}
                <header className="bg-white shadow">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                        <div className="flex justify-between items-center">
                            <motion.div
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                            >
                                <h1 className="text-3xl font-bold text-gray-900">
                                    Mis Visitas
                                </h1>
                                <p className="text-gray-600">Bienvenido, {user?.name}</p>
                            </motion.div>
                            <div className="flex gap-3">
                                <Button
                                    variant="success"
                                    onClick={() => setShowExtraForm(!showExtraForm)}
                                >
                                    Pedir Visita Extra
                                </Button>
                                <Button variant="danger" onClick={logout}>
                                    Cerrar Sesión
                                </Button>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Main Content */}
                <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {/* Extra Visit Request Form */}
                    {showExtraForm && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mb-8"
                        >
                            <Card className="p-6">
                                <h2 className="text-xl font-bold text-gray-900 mb-4">
                                    Solicitar Visita Extra
                                </h2>
                                <textarea
                                    value={extraReason}
                                    onChange={(e) => setExtraReason(e.target.value)}
                                    placeholder="Describe el motivo de la visita extra..."
                                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
                                    rows={4}
                                />
                                <div className="flex gap-3">
                                    <Button variant="success" onClick={handleRequestExtra}>
                                        Enviar Solicitud
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={() => {
                                            setShowExtraForm(false);
                                            setExtraReason('');
                                        }}
                                    >
                                        Cancelar
                                    </Button>
                                </div>
                            </Card>
                        </motion.div>
                    )}

                    {/* Stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                        >
                            <Card className="p-6">
                                <h3 className="text-lg font-medium text-gray-900 mb-2">
                                    Próximas Visitas
                                </h3>
                                <p className="text-4xl font-bold text-blue-600">
                                    {visits.filter(v => v.status === 'pending').length}
                                </p>
                            </Card>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                        >
                            <Card className="p-6">
                                <h3 className="text-lg font-medium text-gray-900 mb-2">
                                    Completadas
                                </h3>
                                <p className="text-4xl font-bold text-green-600">
                                    {visits.filter(v => v.status === 'completed').length}
                                </p>
                            </Card>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                        >
                            <Card className="p-6">
                                <h3 className="text-lg font-medium text-gray-900 mb-2">
                                    Total Visitas
                                </h3>
                                <p className="text-4xl font-bold text-purple-600">
                                    {visits.length}
                                </p>
                            </Card>
                        </motion.div>
                    </div>

                    {/* Upcoming Visits */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                    >
                        <h2 className="text-2xl font-bold text-gray-900 mb-6">
                            Próximas Visitas Programadas
                        </h2>

                        {loading ? (
                            <div className="text-center py-12">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                            </div>
                        ) : visits.length === 0 ? (
                            <Card className="p-12 text-center">
                                <p className="text-gray-500 text-lg">
                                    No tienes visitas programadas
                                </p>
                            </Card>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {visits
                                    .filter(v => v.status === 'pending')
                                    .map((visit, index) => (
                                        <motion.div
                                            key={visit.id}
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            transition={{ delay: 0.1 * index }}
                                        >
                                            <Card className="p-6 hover:shadow-xl transition-shadow">
                                                <div className="flex justify-between items-start mb-4">
                                                    <h3 className="text-lg font-semibold text-gray-900">
                                                        Visita Programada
                                                    </h3>
                                                    <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                                                        Pendiente
                                                    </span>
                                                </div>

                                                <div className="space-y-3">
                                                    <div>
                                                        <p className="text-sm text-gray-500">Fecha</p>
                                                        <p className="text-base font-medium text-gray-900">
                                                            {new Date(visit.scheduled_date).toLocaleDateString('es-ES', {
                                                                weekday: 'long',
                                                                year: 'numeric',
                                                                month: 'long',
                                                                day: 'numeric',
                                                            })}
                                                        </p>
                                                    </div>

                                                    {visit.neighborhood && (
                                                        <div>
                                                            <p className="text-sm text-gray-500">Barrio</p>
                                                            <p className="text-base font-medium text-gray-900">
                                                                {visit.neighborhood.name}
                                                            </p>
                                                        </div>
                                                    )}

                                                    {visit.worker && (
                                                        <div>
                                                            <p className="text-sm text-gray-500">Trabajador Asignado</p>
                                                            <p className="text-base font-medium text-gray-900">
                                                                {visit.worker.name}
                                                            </p>
                                                        </div>
                                                    )}

                                                    {visit.notes && (
                                                        <div>
                                                            <p className="text-sm text-gray-500">Notas</p>
                                                            <p className="text-sm text-gray-700">
                                                                {visit.notes}
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="mt-4 pt-4 border-t border-gray-100">
                                                    <Button variant="outline" size="sm" className="w-full">
                                                        Ver Detalles
                                                    </Button>
                                                </div>
                                            </Card>
                                        </motion.div>
                                    ))}
                            </div>
                        )}
                    </motion.div>

                    {/* Past Visits */}
                    {visits.filter(v => v.status === 'completed').length > 0 && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.6 }}
                            className="mt-12"
                        >
                            <h2 className="text-2xl font-bold text-gray-900 mb-6">
                                Historial de Visitas
                            </h2>

                            <Card className="overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Fecha
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Barrio
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Trabajador
                                                </th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Estado
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {visits
                                                .filter(v => v.status === 'completed')
                                                .map((visit) => (
                                                    <tr key={visit.id} className="hover:bg-gray-50">
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            {new Date(visit.scheduled_date).toLocaleDateString('es-ES')}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            {visit.neighborhood?.name || 'N/A'}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            {visit.worker?.name || 'N/A'}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                                                                Completada
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                        </tbody>
                                    </table>
                                </div>
                            </Card>
                        </motion.div>
                    )}
                </main>
            </div>
        </ProtectedRoute>
    );
}
