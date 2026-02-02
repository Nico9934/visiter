"use client";

import { useEffect, useState, useCallback } from "react";
import DashboardPageLayout from "@/components/DashboardPageLayout";
import FilterBar from "@/components/FilterBar";
import ExpandableTable from "@/components/ExpandableTable";
import TaskModal from "@/components/TaskModal";
import ImagePreviewModal from "@/components/ImagePreviewModal";
import Icons from "@/components/Icons";
import tasksService from "@/services/tasksService";
import visitsService from "@/services/visitsService";
import logger from "@/utils/logger";
import { toast } from "react-toastify";
import useAuth from "@/hooks/useAuth";

export default function TareasPage() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const [tasks, setTasks] = useState([]);
    const [visits, setVisits] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState(null);
    const [typeFilter, setTypeFilter] = useState(null); // null | "extra" | "scheduled"
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const [dataLoaded, setDataLoaded] = useState(false);

    // Cargar visitas - SOLO UNA VEZ
    useEffect(() => {
        let isMounted = true;

        const loadVisits = async () => {
            if (dataLoaded) return; // Evitar duplicados

            try {
                logger.debug('📦 Cargando visitas...');
                const data = await visitsService.getAllVisits();

                if (isMounted) {
                    setVisits(data);
                    setDataLoaded(true);
                    logger.debug('✅ Visitas cargadas');
                }
            } catch (error) {
                console.error("Error al cargar visitas:", error);
            }
        };

        loadVisits();

        return () => {
            isMounted = false;
        };
    }, []); // Sin dependencias - se ejecuta SOLO al montar

    // Fetch tareas
    const fetchTasks = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        try {
            const data = await tasksService.getAllTasks();

            // Filtrar
            let filtered = data;

            // Si es WORKER, solo ver sus tareas asignadas
            if (user?.role === 'WORKER') {
                filtered = filtered.filter(task => task.worker_id === user.id);
            }

            if (debouncedSearchTerm) {
                const searchLower = debouncedSearchTerm.toLowerCase();
                filtered = filtered.filter(task =>
                    task.description?.toLowerCase().includes(searchLower) ||
                    task.visit?.property?.address?.toLowerCase().includes(searchLower)
                );
            }

            if (statusFilter) {
                filtered = filtered.filter(task => task.status === statusFilter);
            }

            if (typeFilter === "extra") {
                filtered = filtered.filter(task => task.is_extra === true);
            } else if (typeFilter === "scheduled") {
                filtered = filtered.filter(task => task.is_extra === false);
            }

            setTasks(filtered);
        } catch (error) {
            console.error("❌ Error al cargar tareas:", error);
            setError("Error al cargar tareas");
            toast.error("Error al cargar tareas");
            setTasks([]);
        } finally {
            setIsLoading(false);
        }
    }, [debouncedSearchTerm, statusFilter, typeFilter, user]);

    // Debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Cargar tareas cuando cambien los filtros o al montar (solo después de cargar datos)
    useEffect(() => {
        if (!dataLoaded) return; // Esperar a que se carguen las visitas

        let isMounted = true;

        const loadTasks = async () => {
            if (isMounted) {
                await fetchTasks();
            }
        };

        loadTasks();

        return () => {
            isMounted = false;
        };
    }, [fetchTasks, dataLoaded]);

    // Crear tarea
    const handleCreateTask = async (formData) => {
        try {
            await tasksService.createTask(formData);
            toast.success("Tarea creada exitosamente");
            setIsCreateDialogOpen(false);
            await fetchTasks();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al crear tarea";
            toast.error(backendMessage);
            console.error("Error al crear tarea:", error);
        }
    };

    // Actualizar tarea
    const handleUpdateTask = async (updatedData) => {
        try {
            await tasksService.updateTask(updatedData.id, updatedData);
            toast.success("Tarea actualizada exitosamente");
            setIsEditDialogOpen(false);
            await fetchTasks();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al actualizar tarea";
            toast.error(backendMessage);
            console.error("Error al actualizar tarea:", error);
        }
    };

    // Aprobar tarea
    const handleApproveTask = async (task) => {
        try {
            // Aprobar con el costo actual de la tarea (puede ser null)
            await tasksService.approveTask(task.id, task.cost);
            toast.success("Tarea aprobada correctamente");
            await fetchTasks();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al aprobar tarea";
            toast.error(backendMessage);
        }
    };

    // Rechazar tarea
    const handleRejectTask = async (task) => {
        if (!confirm("¿Está seguro que desea rechazar esta tarea?")) {
            return;
        }

        try {
            await tasksService.rejectTask(task.id);
            toast.success("Tarea rechazada");
            await fetchTasks();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al rechazar tarea";
            toast.error(backendMessage);
        }
    };

    // Completar tarea
    const handleCompleteTask = async (task) => {
        if (!confirm("¿Marcar esta tarea como completada?")) {
            return;
        }

        try {
            await tasksService.completeTask(task.id);
            toast.success("Tarea completada");
            await fetchTasks();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al completar tarea";
            toast.error(backendMessage);
        }
    };

    // Eliminar tarea
    const handleDelete = async (task) => {
        if (!confirm(`¿Está seguro que desea eliminar esta tarea?`)) {
            return;
        }

        try {
            await tasksService.deleteTask(task.id);
            toast.success("Tarea eliminada exitosamente");
            await fetchTasks();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al eliminar tarea";
            toast.error(backendMessage);
            console.error("Error al eliminar tarea:", error);
        }
    };

    const handleEdit = (task) => {
        setEditingItem(task);
        setIsEditDialogOpen(true);
    };

    const getStatusLabel = (status) => {
        const labels = {
            DRAFT: "Borrador",
            PENDING: "Pendiente",
            APPROVED: "Aprobada",
            REJECTED: "Rechazada",
            COMPLETED: "Completada"
        };
        return labels[status] || status;
    };

    const getStatusColor = (status) => {
        const colors = {
            DRAFT: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
            PENDING: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
            APPROVED: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
            REJECTED: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
            COMPLETED: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
        };
        return colors[status] || "bg-gray-100 text-gray-800";
    };

    // Formatear costo
    const formatCost = (costInCents) => {
        if (!costInCents) return "-";
        const amount = costInCents / 100;
        return `$${amount.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    // Columnas para tabla
    const columns = [
        {
            key: "description",
            label: "Descripción",
            sortable: false,
            render: (value) => (
                <div className="max-w-xs truncate" title={value}>
                    {value || "Sin descripción"}
                </div>
            )
        },
        {
            key: "visit.property.address",
            label: "Propiedad",
            sortable: false,
            render: (value, item) => {
                if (!item.visit?.property) return "Sin asignar";
                return item.visit.property.address;
            }
        },
        {
            key: "visit.property.neighborhood.name",
            label: "Barrio",
            sortable: false,
            render: (value, item) => {
                return item.visit?.property?.neighborhood?.name || "-";
            }
        },
        {
            key: "worker.first_name",
            label: "Trabajador",
            sortable: false,
            render: (value, item) => {
                if (item.worker) {
                    return `${item.worker.first_name} ${item.worker.last_name}`;
                }
                return "Sin asignar";
            }
        },
        {
            key: "visit.scheduled_date",
            label: "Fecha Visita",
            sortable: false,
            render: (value, item) => {
                if (!item.visit?.scheduled_date) return "-";
                const date = new Date(item.visit.scheduled_date);
                return (
                    <div className="text-sm">
                        <div>{date.toLocaleDateString('es-AR')}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                            {date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                    </div>
                );
            }
        },
        {
            key: "is_extra",
            label: "Tipo",
            sortable: false,
            render: (value) => (
                <span className={`px-2 py-1 rounded-full text-xs ${value
                    ? "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                    : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                    }`}>
                    {value ? "Extra" : "Programada"}
                </span>
            )
        },
        {
            key: "status",
            label: "Estado",
            sortable: false,
            render: (value) => (
                <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(value)}`}>
                    {getStatusLabel(value)}
                </span>
            )
        },
        // Solo mostrar columna de costo si es ADMIN
        ...(isAdmin ? [{
            key: "cost",
            label: "Costo",
            sortable: false,
            render: (value) => (
                <span className="font-medium">
                    {formatCost(value)}
                </span>
            )
        }] : [])
    ];

    // Contenido expandido
    const renderExpandedContent = (task) => (
        <div className="bg-muted/50 border-t border-border p-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Información principal - usa 2 columnas si hay foto, 3 si no */}
                <div className={task.photo_url ? "lg:col-span-2" : "lg:col-span-3"}>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase">ID</p>
                            <p className="text-sm text-foreground font-medium mt-1">{task.id}</p>
                        </div>
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase">Descripción</p>
                            <p className="text-sm text-foreground font-medium mt-1">{task.description || "Sin descripción"}</p>
                        </div>
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase">Trabajador</p>
                            <p className="text-sm text-foreground font-medium mt-1">
                                {task.worker ? `${task.worker.first_name} ${task.worker.last_name}` : "Sin asignar"}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase">Propiedad</p>
                            <p className="text-sm text-foreground font-medium mt-1">{task.visit?.property?.address || "Sin asignar"}</p>
                        </div>
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase">Fecha Visita</p>
                            <p className="text-sm text-foreground font-medium mt-1">
                                {task.visit ? new Date(task.visit.scheduled_date).toLocaleDateString() : "-"}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase">Tipo</p>
                            <span className={`inline-block px-2 py-1 rounded-full text-xs ${task.is_extra
                                ? "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                                : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                                }`}>
                                {task.is_extra ? "Tarea Extra" : "Tarea Programada"}
                            </span>
                        </div>
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase">Estado</p>
                            <span className={`inline-block px-2 py-1 rounded-full text-xs ${getStatusColor(task.status)}`}>
                                {getStatusLabel(task.status)}
                            </span>
                        </div>
                        {isAdmin && (
                            <div>
                                <p className="text-xs font-medium text-muted-foreground uppercase">Costo</p>
                                <p className="text-sm text-foreground font-medium mt-1 text-lg">{formatCost(task.cost)}</p>
                            </div>
                        )}
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase">Fecha Creación</p>
                            <p className="text-sm text-foreground font-medium mt-1">{new Date(task.created_at).toLocaleDateString()}</p>
                        </div>
                        {task.photo_url && (
                            <div>
                                <p className="text-xs font-medium text-muted-foreground uppercase">Imagen</p>
                                <button
                                    onClick={() => setPreviewImage({ url: task.photo_url, title: task.description })}
                                    className="mt-1 px-3 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors flex items-center gap-1 text-sm"
                                >
                                    <Icons.Eye className="h-4 w-4" />
                                    Ver Foto
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Fotos de la Tarea - Columna derecha */}
                {task.photo_url && (
                    <div className="lg:col-span-1">
                        <p className="text-xs font-medium text-muted-foreground uppercase mb-2">Fotos de la Tarea</p>
                        <div className="flex flex-col gap-3">
                            <div
                                className="relative group cursor-pointer"
                                onClick={() => setPreviewImage({ url: task.photo_url, title: task.description })}
                            >
                                <img
                                    src={task.photo_url}
                                    alt={task.description}
                                    className="w-full h-48 object-cover rounded-lg border-2 border-gray-200 dark:border-gray-600 group-hover:border-blue-500 transition-colors"
                                />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-lg flex items-center justify-center">
                                    <Icons.Eye className="h-8 w-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    // Acciones
    const renderCustomActions = (task) => (
        <div className="flex gap-1 items-center">
            {/* Botones de aprobación (solo para PENDING y ADMIN) */}
            {isAdmin && task.status === "PENDING" && (
                <>
                    <button
                        onClick={() => handleApproveTask(task)}
                        className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"
                        title="Aprobar"
                    >
                        <Icons.Check className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => handleRejectTask(task)}
                        className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                        title="Rechazar"
                    >
                        <Icons.X className="h-4 w-4" />
                    </button>
                </>
            )}

            {/* Botón completar (solo para APPROVED) */}
            {task.status === "APPROVED" && (
                <button
                    onClick={() => handleCompleteTask(task)}
                    className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"
                    title="Completar Tarea"
                >
                    <Icons.CheckCircle className="h-4 w-4" />
                </button>
            )}

            {/* Botones de editar y eliminar (solo ADMIN) */}
            {isAdmin && (
                <>
                    <button
                        onClick={() => handleEdit(task)}
                        className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                        title="Editar"
                    >
                        <Icons.Edit className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => handleDelete(task)}
                        className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                        title="Eliminar"
                    >
                        <Icons.Trash className="h-4 w-4" />
                    </button>
                </>
            )}
        </div>
    );

    // Filtros
    const filters = [
        {
            type: "select",
            label: "Estado",
            value: statusFilter || "all",
            onChange: (value) => setStatusFilter(value === "all" ? null : value),
            options: [
                { label: "Todos", value: "all" },
                { label: "Borradores", value: "DRAFT" },
                { label: "Pendientes", value: "PENDING" },
                { label: "Aprobadas", value: "APPROVED" },
                { label: "Completadas", value: "COMPLETED" }
            ]
        },
        {
            type: "select",
            label: "Tipo",
            value: typeFilter || "all",
            onChange: (value) => setTypeFilter(value === "all" ? null : value),
            options: [
                { label: "Todas", value: "all" },
                { label: "Programadas", value: "scheduled" },
                { label: "Extras", value: "extra" }
            ]
        }
    ];

    return (
        <DashboardPageLayout
            title="Tareas"
            searchValue={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Buscar por descripción o propiedad..."
            searchLabel="Buscar"
            actionLabel={isAdmin ? "Nueva Tarea" : undefined}
            onActionClick={isAdmin ? () => setIsCreateDialogOpen(true) : undefined}
            filters={<FilterBar filters={filters} />}
            error={error ? "Error al cargar Tareas" : null}
            errorIcon={<Icons.Clipboard className="h-12 w-12 text-red-500 mx-auto mb-4" />}
        >
            <ExpandableTable
                data={tasks}
                columns={columns}
                isLoading={isLoading}
                emptyMessage={searchTerm ? "No se encontraron tareas" : "No hay tareas registradas"}
                renderExpandedContent={renderExpandedContent}
                renderCustomActions={renderCustomActions}
            />

            {/* Modal Crear Tarea */}
            {isCreateDialogOpen && (
                <TaskModal
                    isOpen={isCreateDialogOpen}
                    onClose={() => setIsCreateDialogOpen(false)}
                    onSave={handleCreateTask}
                    title="Nueva Tarea"
                    visits={visits}
                />
            )}

            {/* Modal Editar Tarea */}
            {isEditDialogOpen && editingItem && (
                <TaskModal
                    isOpen={isEditDialogOpen}
                    onClose={() => setIsEditDialogOpen(false)}
                    onSave={handleUpdateTask}
                    title="Editar Tarea"
                    initialData={editingItem}
                    visits={visits}
                />
            )}

            {/* Modal Preview Imagen */}
            {previewImage && (
                <ImagePreviewModal
                    imageUrl={previewImage.url}
                    title={previewImage.title}
                    onClose={() => setPreviewImage(null)}
                />
            )}
        </DashboardPageLayout>
    );
}

