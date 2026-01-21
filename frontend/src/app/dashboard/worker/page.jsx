'use client';

import { motion } from 'framer-motion';
import ProtectedRoute from '@/components/ProtectedRoute';
import useAuth from '@/hooks/useAuth';
import { useTasks } from '@/hooks/useTasks';
import Button from '@/components/Button';
import TaskCard from '@/components/TaskCard';
import { useState, useEffect } from 'react';

export default function WorkerDashboard() {
    const { user, logout } = useAuth();
    const { tasks, loading, fetchDailyTasks, completeTask, uploadPhoto } = useTasks();
    const [selectedTask, setSelectedTask] = useState(null);

    // Cargar tareas al montar el componente
    useEffect(() => {
        if (user) {
            fetchDailyTasks();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    const handlePhotoUpload = async (taskId, event) => {
        const file = event.target.files[0];
        if (file) {
            const formData = new FormData();
            formData.append('photo', file);
            try {
                await uploadPhoto(taskId, formData);
            } catch (error) {
                console.error('Error al subir foto:', error);
            }
        }
    };

    const handleCompleteTask = async (taskId) => {
        try {
            await completeTask(taskId);
        } catch (error) {
            console.error('Error al completar tarea:', error);
        }
    };

    return (
        <ProtectedRoute allowedRoles={['WORKER']}>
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
                                    Hoja de Ruta
                                </h1>
                                <p className="text-gray-600">Bienvenido, {user?.name}</p>
                            </motion.div>
                            <div className="flex gap-3">
                                <Button variant="secondary" onClick={fetchDailyTasks}>
                                    Actualizar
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
                    {/* Stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                            className="bg-white rounded-lg shadow p-6"
                        >
                            <h3 className="text-lg font-medium text-gray-900 mb-2">
                                Tareas del Día
                            </h3>
                            <p className="text-4xl font-bold text-blue-600">
                                {tasks.length}
                            </p>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="bg-white rounded-lg shadow p-6"
                        >
                            <h3 className="text-lg font-medium text-gray-900 mb-2">
                                Completadas
                            </h3>
                            <p className="text-4xl font-bold text-green-600">
                                {tasks.filter(t => t.status === 'completed').length}
                            </p>
                        </motion.div>

                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className="bg-white rounded-lg shadow p-6"
                        >
                            <h3 className="text-lg font-medium text-gray-900 mb-2">
                                Pendientes
                            </h3>
                            <p className="text-4xl font-bold text-yellow-600">
                                {tasks.filter(t => t.status === 'pending').length}
                            </p>
                        </motion.div>
                    </div>

                    {/* Tasks List */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                    >
                        <h2 className="text-2xl font-bold text-gray-900 mb-6">
                            Mis Tareas de Hoy
                        </h2>

                        {loading ? (
                            <div className="text-center py-12">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                            </div>
                        ) : tasks.length === 0 ? (
                            <div className="text-center py-12 bg-white rounded-lg shadow">
                                <p className="text-gray-500 text-lg">
                                    No hay tareas asignadas para hoy
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {tasks.map((task, index) => (
                                    <div key={task.id}>
                                        <TaskCard task={task} index={index} />

                                        {/* Acciones de la tarea */}
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            transition={{ delay: 0.1 * index + 0.2 }}
                                            className="mt-3 space-y-2"
                                        >
                                            {task.status !== 'completed' && (
                                                <>
                                                    <label className="block">
                                                        <input
                                                            type="file"
                                                            accept="image/*"
                                                            onChange={(e) => handlePhotoUpload(task.id, e)}
                                                            className="hidden"
                                                            id={`photo-${task.id}`}
                                                        />
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="w-full"
                                                            onClick={() => document.getElementById(`photo-${task.id}`).click()}
                                                        >
                                                            📸 Subir Foto
                                                        </Button>
                                                    </label>

                                                    <Button
                                                        variant="success"
                                                        size="sm"
                                                        className="w-full"
                                                        onClick={() => handleCompleteTask(task.id)}
                                                    >
                                                        ✓ Completar Tarea
                                                    </Button>
                                                </>
                                            )}
                                        </motion.div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </motion.div>
                </main>
            </div>
        </ProtectedRoute>
    );
}
