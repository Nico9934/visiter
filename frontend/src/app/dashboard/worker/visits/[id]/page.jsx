"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "react-toastify";
import WorkerTaskCard from "@/components/WorkerTaskCard";
import Icons from "@/components/Icons";
import visitsService from "@/services/visitsService";
import tasksService from "@/services/tasksService";
import cloudinaryService from "@/services/api";
import ProtectedRoute from "@/components/ProtectedRoute";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function VisitDetailPage() {
    const params = useParams();
    const router = useRouter();
    const visitId = params.id;

    const [visit, setVisit] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [completedHistory, setCompletedHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [finalizing, setFinalizing] = useState(false);

    useEffect(() => {
        loadVisitData();
        loadCompletedHistory();
    }, [visitId]);

    const loadVisitData = async () => {
        try {
            setLoading(true);
            const [visitData, tasksData] = await Promise.all([
                visitsService.getVisitById(visitId),
                tasksService.getTasksByVisit(visitId)
            ]);
            setVisit(visitData);
            setTasks(tasksData);

            // Cargar desde localStorage en caso de offline
            const offlineData = localStorage.getItem(`visit_${visitId}_tasks`);
            if (offlineData) {
                const offlineTasks = JSON.parse(offlineData);
                // Merge con datos del servidor
                setTasks(tasksData.map(task => {
                    const offlineTask = offlineTasks.find(t => t.id === task.id);
                    return offlineTask || task;
                }));
            }
        } catch (error) {
            console.error("Error al cargar visita:", error);
            toast.error("Error al cargar la visita");

            // Intentar cargar desde localStorage
            const offlineData = localStorage.getItem(`visit_${visitId}_tasks`);
            if (offlineData) {
                setTasks(JSON.parse(offlineData));
                toast.info("Trabajando en modo offline");
            }
        } finally {
            setLoading(false);
        }
    };

    const loadCompletedHistory = async () => {
        try {
            const allTasks = await tasksService.getAllTasks({ status: "COMPLETED" });
            const sorted = allTasks
                .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
                .slice(0, 5);
            setCompletedHistory(sorted);
        } catch (error) {
            console.error("Error al cargar historial:", error);
        }
    };

    const handleToggleComplete = async (taskId) => {
        try {
            const task = tasks.find(t => t.id === taskId);
            const newStatus = task.status === "COMPLETED" ? "PENDING" : "COMPLETED";

            // Actualizar localmente primero (optimistic update)
            const updatedTasks = tasks.map(t =>
                t.id === taskId ? { ...t, status: newStatus } : t
            );
            setTasks(updatedTasks);

            // Guardar en localStorage
            localStorage.setItem(`visit_${visitId}_tasks`, JSON.stringify(updatedTasks));

            // Intentar actualizar en servidor
            try {
                await tasksService.updateTask(taskId, { status: newStatus });
                toast.success(newStatus === "COMPLETED" ? "Tarea completada" : "Tarea marcada como pendiente");

                if (newStatus === "COMPLETED") {
                    loadCompletedHistory();
                }
            } catch (error) {
                toast.warning("Cambio guardado localmente. Se sincronizará cuando haya conexión");
            }
        } catch (error) {
            console.error("Error al cambiar estado:", error);
            toast.error("Error al cambiar estado de la tarea");
        }
    };

    const handleUploadPhotos = async (taskId, files) => {
        const formData = new FormData();
        files.forEach((file, index) => {
            formData.append(`photos`, file);
        });

        try {
            // Subir a Cloudinary
            await cloudinaryService.post(`/cloudinary/upload-multiple`, formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
                params: {
                    task_id: taskId
                }
            });

            // Actualizar contador de fotos
            const updatedTasks = tasks.map(t =>
                t.id === taskId
                    ? { ...t, photo_count: (t.photo_count || 0) + files.length }
                    : t
            );
            setTasks(updatedTasks);
            localStorage.setItem(`visit_${visitId}_tasks`, JSON.stringify(updatedTasks));

            return true;
        } catch (error) {
            // Guardar en localStorage para subir después
            const pendingUploads = JSON.parse(localStorage.getItem("pending_uploads") || "[]");
            pendingUploads.push({
                taskId,
                files: files.map(f => ({ name: f.name, size: f.size, type: f.type })),
                timestamp: new Date().toISOString()
            });
            localStorage.setItem("pending_uploads", JSON.stringify(pendingUploads));

            throw new Error("Sin conexión. Fotos guardadas para subir después");
        }
    };

    const handleFinalizeVisit = async () => {
        const incompleteTasks = tasks.filter(t => t.status !== "COMPLETED");

        if (incompleteTasks.length > 0) {
            const confirm = window.confirm(
                `Hay ${incompleteTasks.length} tarea(s) sin completar. ¿Deseas finalizar la visita de todas formas?`
            );
            if (!confirm) return;
        }

        try {
            setFinalizing(true);
            await visitsService.updateVisit(visitId, { status: "COMPLETED" });
            toast.success("Visita finalizada exitosamente");
            router.push("/dashboard/worker");
        } catch (error) {
            console.error("Error al finalizar visita:", error);
            toast.error("Error al finalizar la visita");
        } finally {
            setFinalizing(false);
        }
    };

    if (loading) {
        return (
            <ProtectedRoute allowedRoles={["WORKER"]}>
                <div className="flex items-center justify-center h-screen">
                    <LoadingSpinner />
                </div>
            </ProtectedRoute>
        );
    }

    const pendingTasks = tasks.filter(t => t.status !== "COMPLETED");
    const completedTasks = tasks.filter(t => t.status === "COMPLETED");
    const progress = tasks.length > 0 ? (completedTasks.length / tasks.length) * 100 : 0;

    return (
        <ProtectedRoute allowedRoles={["WORKER"]}>
            <div className="min-h-screen bg-background pb-20">
                {/* Header */}
                <div className="bg-card border-b border-border sticky top-0 z-10">
                    <div className="max-w-4xl mx-auto px-4 py-4">
                        <button
                            onClick={() => router.back()}
                            className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4"
                        >
                            <Icons.ChevronLeft className="w-4 h-4" />
                            <span className="text-sm">Volver</span>
                        </button>

                        <div className="space-y-3">
                            <div className="flex items-start justify-between">
                                <div>
                                    <h1 className="text-2xl font-bold text-foreground">
                                        Visita #{visit?.id}
                                    </h1>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        {visit?.property?.address || "Sin dirección"}
                                    </p>
                                </div>
                                <div className={`px-3 py-1 rounded-full text-xs font-medium ${visit?.status === "COMPLETED"
                                        ? "bg-green-100 text-green-700"
                                        : "bg-blue-100 text-blue-700"
                                    }`}>
                                    {visit?.status === "COMPLETED" ? "Completada" : "En progreso"}
                                </div>
                            </div>

                            {/* Barra de progreso */}
                            <div className="space-y-1">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Progreso</span>
                                    <span className="font-medium text-foreground">
                                        {completedTasks.length} / {tasks.length} tareas
                                    </span>
                                </div>
                                <div className="h-2 bg-muted rounded-full overflow-hidden">
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${progress}%` }}
                                        transition={{ duration: 0.5 }}
                                        className="h-full bg-primary"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
                    {/* Tareas pendientes */}
                    <div>
                        <h2 className="text-lg font-semibold text-foreground mb-4">
                            Tareas Pendientes ({pendingTasks.length})
                        </h2>
                        <div className="space-y-3">
                            <AnimatePresence>
                                {pendingTasks.map((task) => (
                                    <WorkerTaskCard
                                        key={task.id}
                                        task={task}
                                        onToggleComplete={handleToggleComplete}
                                        onUploadPhotos={handleUploadPhotos}
                                        disabled={visit?.status === "COMPLETED"}
                                    />
                                ))}
                            </AnimatePresence>
                            {pendingTasks.length === 0 && (
                                <div className="text-center py-8 text-muted-foreground">
                                    <Icons.CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-500" />
                                    <p>¡Todas las tareas completadas!</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Tareas completadas */}
                    {completedTasks.length > 0 && (
                        <div>
                            <h2 className="text-lg font-semibold text-foreground mb-4">
                                Tareas Completadas ({completedTasks.length})
                            </h2>
                            <div className="space-y-3">
                                {completedTasks.map((task) => (
                                    <WorkerTaskCard
                                        key={task.id}
                                        task={task}
                                        onToggleComplete={handleToggleComplete}
                                        onUploadPhotos={handleUploadPhotos}
                                        disabled={visit?.status === "COMPLETED"}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Historial de tareas completadas recientes */}
                    {completedHistory.length > 0 && (
                        <div className="bg-muted/50 rounded-lg p-4">
                            <h3 className="text-sm font-semibold text-foreground mb-3">
                                Historial Reciente
                            </h3>
                            <div className="space-y-2">
                                {completedHistory.map((task) => (
                                    <div
                                        key={task.id}
                                        className="flex items-center justify-between text-sm"
                                    >
                                        <div className="flex items-center gap-2">
                                            <Icons.CheckCircle className="w-4 h-4 text-green-500" />
                                            <span className="text-foreground">{task.task_type}</span>
                                        </div>
                                        <span className="text-muted-foreground text-xs">
                                            {new Date(task.updated_at).toLocaleDateString()}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Botón de finalizar visita */}
                    {visit?.status !== "COMPLETED" && (
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleFinalizeVisit}
                            disabled={finalizing}
                            className="w-full py-4 bg-green-600 text-white rounded-lg font-semibold text-lg shadow-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                        >
                            {finalizing ? "Finalizando..." : "Finalizar Visita"}
                        </motion.button>
                    )}
                </div>
            </div>
        </ProtectedRoute>
    );
}
