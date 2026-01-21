'use client';

import { motion } from 'framer-motion';
import ProtectedRoute from '@/components/ProtectedRoute';
import useAuth from '@/hooks/useAuth';
import { useState, useEffect } from 'react';
import statsService from '@/services/statsService';
import Icons from '@/components/Icons';

export default function AdminDashboard() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const [stats, setStats] = useState(null);
    const [workerStats, setWorkerStats] = useState([]);
    const [clientStats, setClientStats] = useState([]);
    const [costStats, setCostStats] = useState(null);
    const [workerPersonalStats, setWorkerPersonalStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            if (isAdmin) {
                const [overview, workers, clients, costs] = await Promise.all([
                    statsService.getOverview(),
                    statsService.getWorkerStats(5),
                    statsService.getClientStats(5),
                    statsService.getTaskCostStats()
                ]);
                setStats(overview);
                setWorkerStats(workers);
                setClientStats(clients);
                setCostStats(costs);
            } else {
                // Para workers, solo cargar sus estadísticas personales
                const overview = await statsService.getOverview();
                setStats(overview);
                // Aquí podríamos cargar stats personales del worker
                // Por ahora usamos las stats generales pero sin costos
            }
        } catch (error) {
            console.error('Error cargando estadísticas:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <ProtectedRoute allowedRoles={['ADMIN', 'WORKER']}>
                <div className="min-h-screen bg-background flex items-center justify-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                </div>
            </ProtectedRoute>
        );
    }

    return (
        <ProtectedRoute allowedRoles={['ADMIN', 'WORKER']}>
            <div className="min-h-screen bg-background p-3 sm:p-6 pt-16 md:pt-6">
                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                        {isAdmin ? 'Panel de Administración' : 'Panel de Trabajador'}
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Bienvenido, {user?.first_name || user?.email}
                    </p>
                </div>

                {/* Resumen general */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-card border border-border rounded-lg p-4 shadow-sm"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <h3 className="text-sm font-medium text-muted-foreground">Total Visitas</h3>
                            <Icons.Calendar className="h-5 w-5 text-blue-500" />
                        </div>
                        <p className="text-2xl font-bold text-foreground">{stats?.visits?.total || 0}</p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="bg-card border border-border rounded-lg p-4 shadow-sm"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <h3 className="text-sm font-medium text-muted-foreground">Total Tareas</h3>
                            <Icons.CheckSquare className="h-5 w-5 text-green-500" />
                        </div>
                        <p className="text-2xl font-bold text-foreground">{stats?.tasks?.total || 0}</p>
                    </motion.div>

                    {/* Solo mostrar Costo Promedio a ADMIN */}
                    {isAdmin && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="bg-card border border-border rounded-lg p-4 shadow-sm"
                        >
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-sm font-medium text-muted-foreground">Costo Promedio</h3>
                                <Icons.DollarSign className="h-5 w-5 text-yellow-500" />
                            </div>
                            <p className="text-2xl font-bold text-foreground">
                                ${(stats?.tasks?.average_cost / 100 || 0).toFixed(2)}
                            </p>
                        </motion.div>
                    )}

                    {/* Para WORKER mostrar tareas completadas */}
                    {!isAdmin && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="bg-card border border-border rounded-lg p-4 shadow-sm"
                        >
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-sm font-medium text-muted-foreground">Tareas Completadas</h3>
                                <Icons.CheckCircle className="h-5 w-5 text-green-500" />
                            </div>
                            <p className="text-2xl font-bold text-foreground">{stats?.tasks?.completed || 0}</p>
                        </motion.div>
                    )}

                    {isAdmin && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className="bg-card border border-border rounded-lg p-4 shadow-sm"
                        >
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-sm font-medium text-muted-foreground">Total Clientes</h3>
                                <Icons.Users className="h-5 w-5 text-purple-500" />
                            </div>
                            <p className="text-2xl font-bold text-foreground">{stats?.users?.total_clients || 0}</p>
                        </motion.div>
                    )}

                    {/* Para WORKER mostrar tareas pendientes */}
                    {!isAdmin && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className="bg-card border border-border rounded-lg p-4 shadow-sm"
                        >
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-sm font-medium text-muted-foreground">Tareas Pendientes</h3>
                                <Icons.Clock className="h-5 w-5 text-yellow-500" />
                            </div>
                            <p className="text-2xl font-bold text-foreground">{stats?.tasks?.pending || 0}</p>
                        </motion.div>
                    )}
                </div>

                {/* Top Trabajadores - Solo Admin */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                    {isAdmin && (
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.4 }}
                            className="bg-card border border-border rounded-lg p-4 sm:p-6 shadow-sm"
                        >
                            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                <Icons.Award className="h-5 w-5 text-blue-500" />
                                Top Trabajadores
                            </h3>
                            <div className="space-y-3">
                                {workerStats.slice(0, 5).map((worker, index) => (
                                    <div key={worker.worker_id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                        <div className="flex items-center gap-3">
                                            <div className="flex items-center justify-center w-8 h-8 bg-primary text-primary-foreground rounded-full text-sm font-bold">
                                                {index + 1}
                                            </div>
                                            <div>
                                                <p className="font-medium text-foreground text-sm">{worker.name}</p>
                                                <p className="text-xs text-muted-foreground">{worker.completed_visits} visitas completadas</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm font-semibold text-green-600 dark:text-green-400">
                                                {worker.completion_rate}%
                                            </p>
                                            <p className="text-xs text-muted-foreground">Eficiencia</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    )}

                    {/* Historial de Tareas del Worker */}
                    {!isAdmin && (
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.4 }}
                            className="bg-card border border-border rounded-lg p-4 sm:p-6 shadow-sm"
                        >
                            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                <Icons.Activity className="h-5 w-5 text-blue-500" />
                                Mis Estadísticas
                            </h3>
                            <div className="space-y-4">
                                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                    <div className="flex items-center gap-3">
                                        <Icons.CheckCircle className="h-8 w-8 text-green-500" />
                                        <div>
                                            <p className="font-medium text-foreground text-sm">Tareas Completadas</p>
                                            <p className="text-xs text-muted-foreground">Total este mes</p>
                                        </div>
                                    </div>
                                    <p className="text-2xl font-bold text-foreground">{stats?.tasks?.completed || 0}</p>
                                </div>
                                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                    <div className="flex items-center gap-3">
                                        <Icons.Clock className="h-8 w-8 text-yellow-500" />
                                        <div>
                                            <p className="font-medium text-foreground text-sm">Tareas Pendientes</p>
                                            <p className="text-xs text-muted-foreground">Por completar</p>
                                        </div>
                                    </div>
                                    <p className="text-2xl font-bold text-foreground">{stats?.tasks?.pending || 0}</p>
                                </div>
                                <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                    <div className="flex items-center gap-3">
                                        <Icons.TrendingUp className="h-8 w-8 text-blue-500" />
                                        <div>
                                            <p className="font-medium text-foreground text-sm">Tasa de Completado</p>
                                            <p className="text-xs text-muted-foreground">Porcentaje de éxito</p>
                                        </div>
                                    </div>
                                    <p className="text-2xl font-bold text-foreground">
                                        {stats?.tasks?.total > 0 
                                            ? Math.round((stats?.tasks?.completed / stats?.tasks?.total) * 100) 
                                            : 0}%
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* Top Clientes - Solo Admin */}
                    {isAdmin && (
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.5 }}
                            className="bg-card border border-border rounded-lg p-4 sm:p-6 shadow-sm"
                        >
                            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                                <Icons.TrendingUp className="h-5 w-5 text-purple-500" />
                                Clientes Más Activos
                            </h3>
                            <div className="space-y-3">
                                {clientStats.slice(0, 5).map((client, index) => (
                                    <div key={client.client_id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                        <div className="flex items-center gap-3">
                                            <div className="flex items-center justify-center w-8 h-8 bg-purple-600 text-white rounded-full text-sm font-bold">
                                                {index + 1}
                                            </div>
                                            <div>
                                                <p className="font-medium text-foreground text-sm">{client.name}</p>
                                                <p className="text-xs text-muted-foreground">{client.total_properties} propiedades</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm font-semibold text-purple-600 dark:text-purple-400">
                                                {client.total_tasks}
                                            </p>
                                            <p className="text-xs text-muted-foreground">Tareas</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </div>

                {/* Costos - Solo Admin */}
                {isAdmin && costStats && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.6 }}
                        className="bg-card border border-border rounded-lg p-4 sm:p-6 shadow-sm mb-6"
                    >
                        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                            <Icons.DollarSign className="h-5 w-5 text-yellow-500" />
                            Análisis de Costos
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {costStats.by_type?.map((type) => (
                                <div key={type.type} className="p-4 bg-muted/50 rounded-lg">
                                    <p className="text-sm text-muted-foreground mb-1">
                                        {type.type === 'extra' ? 'Tareas Extras' : 'Tareas Programadas'}
                                    </p>
                                    <p className="text-2xl font-bold text-foreground">
                                        ${(type.average_cost / 100).toFixed(2)}
                                    </p>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {type.count} tareas - Total: ${(type.total_cost / 100).toFixed(2)}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </div>
        </ProtectedRoute>
    );
}
