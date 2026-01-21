"use client";

import { useEffect, useState, useCallback } from "react";
import DashboardPageLayout from "@/components/DashboardPageLayout";
import FilterBar from "@/components/FilterBar";
import ExpandableTable from "@/components/ExpandableTable";
import Calendar from "@/components/Calendar";
import VisitModal from "@/components/VisitModal";
import Icons from "@/components/Icons";
import visitsService from "@/services/visitsService";
import propertiesService from "@/services/propertiesService";
import usersService from "@/services/usersService";
import logger from "@/utils/logger";
import { toast } from "react-toastify";

export default function VisitasPage() {
    const [visits, setVisits] = useState([]);
    const [properties, setProperties] = useState([]);
    const [workers, setWorkers] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState(null);
    const [workerFilter, setWorkerFilter] = useState(null);
    const [viewMode, setViewMode] = useState("table"); // table | calendar
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [dataLoaded, setDataLoaded] = useState(false);

    // Cargar datos iniciales (properties y workers) - SOLO UNA VEZ
    useEffect(() => {
        let isMounted = true;

        const loadData = async () => {
            if (dataLoaded) return; // Evitar duplicados

            try {
                logger.debug('📦 Cargando properties y workers...');
                const [propertiesData, workersData] = await Promise.all([
                    propertiesService.getAllProperties(),
                    usersService.getAllUsers({ role: "WORKER", active: true })
                ]);

                if (isMounted) {
                    setProperties(propertiesData);
                    setWorkers(workersData);
                    setDataLoaded(true);
                    logger.debug('✅ Properties y workers cargados');
                }
            } catch (error) {
                console.error("Error al cargar datos iniciales:", error);
            }
        };

        loadData();

        return () => {
            isMounted = false;
        };
    }, []); // Sin dependencias - se ejecuta SOLO al montar

    // Fetch visitas
    const fetchVisits = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        try {
            const data = await visitsService.getAllVisits();

            // Filtrar
            let filtered = data;

            if (debouncedSearchTerm) {
                const searchLower = debouncedSearchTerm.toLowerCase();
                filtered = filtered.filter(visit =>
                    visit.property?.address?.toLowerCase().includes(searchLower) ||
                    visit.worker?.first_name?.toLowerCase().includes(searchLower) ||
                    visit.worker?.last_name?.toLowerCase().includes(searchLower)
                );
            }

            if (statusFilter) {
                filtered = filtered.filter(visit => visit.status === statusFilter);
            }

            if (workerFilter) {
                filtered = filtered.filter(visit => visit.worker_id === parseInt(workerFilter));
            }

            setVisits(filtered);
        } catch (error) {
            console.error("❌ Error al cargar visitas:", error);
            setError("Error al cargar visitas");
            toast.error("Error al cargar visitas");
            setVisits([]);
        } finally {
            setIsLoading(false);
        }
    }, [debouncedSearchTerm, statusFilter, workerFilter]);

    // Debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Cargar visitas cuando cambien los filtros o al montar (solo después de cargar datos)
    useEffect(() => {
        if (!dataLoaded) return; // Esperar a que se carguen properties/workers

        let isMounted = true;

        const loadVisits = async () => {
            if (isMounted) {
                await fetchVisits();
            }
        };

        loadVisits();

        return () => {
            isMounted = false;
        };
    }, [fetchVisits, dataLoaded]);

    // Crear visita
    const handleCreateVisit = async (formData) => {
        try {
            await visitsService.createVisit(formData);
            toast.success("Visita creada exitosamente");
            setIsCreateDialogOpen(false);
            await fetchVisits();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al crear visita";
            toast.error(backendMessage);
            console.error("Error al crear visita:", error);
        }
    };

    // Actualizar visita
    const handleUpdateVisit = async (updatedData) => {
        try {
            await visitsService.updateVisit(updatedData.id, updatedData);
            toast.success("Visita actualizada exitosamente");
            setIsEditDialogOpen(false);
            await fetchVisits();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al actualizar visita";
            toast.error(backendMessage);
            console.error("Error al actualizar visita:", error);
        }
    };

    // Eliminar visita
    const handleDelete = async (visit) => {
        if (!confirm(`¿Está seguro que desea eliminar esta visita?`)) {
            return;
        }

        try {
            await visitsService.deleteVisit(visit.id);
            toast.success("Visita eliminada exitosamente");
            await fetchVisits();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al eliminar visita";
            toast.error(backendMessage);
            console.error("Error al eliminar visita:", error);
        }
    };

    const handleEdit = (visit) => {
        setEditingItem(visit);
        setIsEditDialogOpen(true);
    };

    const getStatusLabel = (status) => {
        const labels = {
            PLANNED: "Programada",
            IN_PROGRESS: "En Progreso",
            COMPLETED: "Completada"
        };
        return labels[status] || status;
    };

    const getStatusColor = (status) => {
        const colors = {
            PLANNED: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
            IN_PROGRESS: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
            COMPLETED: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
        };
        return colors[status] || "bg-gray-100 text-gray-800";
    };

    // Columnas para tabla
    const columns = [
        {
            key: "property.address",
            label: "Propiedad",
            sortable: false,
            render: (value, item) => {
                return item.property?.address || "Sin asignar";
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
            key: "scheduled_date",
            label: "Fecha Programada",
            sortable: true,
            render: (value) => new Date(value).toLocaleString('es-ES', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            })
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
        }
    ];

    // Contenido expandido
    const renderExpandedContent = (visit) => (
        <div className="p-4 bg-gray-50 dark:bg-gray-900/50 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">ID</p>
                    <p className="font-medium dark:text-gray-100">{visit.id}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Propiedad</p>
                    <p className="font-medium dark:text-gray-100">{visit.property?.address || "Sin asignar"}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Lote/Manzana</p>
                    <p className="font-medium dark:text-gray-100">
                        {visit.property ? `Lote ${visit.property.lot_number}, Manzana ${visit.property.block_number}` : "-"}
                    </p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Trabajador</p>
                    <p className="font-medium dark:text-gray-100">
                        {visit.worker ? `${visit.worker.first_name} ${visit.worker.last_name}` : "Sin asignar"}
                    </p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Email Trabajador</p>
                    <p className="font-medium dark:text-gray-100">{visit.worker?.email || "-"}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Fecha Creación</p>
                    <p className="font-medium dark:text-gray-100">{new Date(visit.created_at).toLocaleDateString()}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Estado</p>
                    <span className={`inline-block px-2 py-1 rounded-full text-xs ${getStatusColor(visit.status)}`}>
                        {getStatusLabel(visit.status)}
                    </span>
                </div>
            </div>
        </div>
    );

    // Acciones
    const renderCustomActions = (visit) => (
        <div className="flex gap-2">
            <button
                onClick={() => handleEdit(visit)}
                className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                title="Editar"
            >
                <Icons.Edit className="h-4 w-4" />
            </button>
            <button
                onClick={() => handleDelete(visit)}
                className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                title="Eliminar"
            >
                <Icons.Trash className="h-4 w-4" />
            </button>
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
                { label: "Programadas", value: "PLANNED" },
                { label: "En Progreso", value: "IN_PROGRESS" },
                { label: "Completadas", value: "COMPLETED" }
            ]
        },
        {
            type: "select",
            label: "Trabajador",
            value: workerFilter || "",
            onChange: (value) => setWorkerFilter(value === "" ? null : value),
            options: [
                { label: "Todos los trabajadores", value: "" },
                ...workers.map(worker => ({
                    label: `${worker.first_name} ${worker.last_name}`,
                    value: worker.id.toString()
                }))
            ]
        },
        {
            type: "button-group",
            label: "Vista",
            value: viewMode,
            onChange: (value) => setViewMode(value),
            options: [
                { label: "Tabla", value: "table", activeColor: "bg-primary" },
                { label: "Calendario", value: "calendar", activeColor: "bg-primary" }
            ]
        }
    ];

    return (
        <DashboardPageLayout
            title="Visitas"
            searchValue={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Buscar por propiedad o trabajador..."
            searchLabel="Buscar"
            actionLabel="Nueva Visita"
            onActionClick={() => setIsCreateDialogOpen(true)}
            filters={<FilterBar filters={filters} />}
            error={error ? "Error al cargar Visitas" : null}
            errorIcon={<Icons.Calendar className="h-12 w-12 text-red-500 mx-auto mb-4" />}
        >
            {viewMode === "table" ? (
                <ExpandableTable
                    data={visits}
                    columns={columns}
                    isLoading={isLoading}
                    emptyMessage={searchTerm ? "No se encontraron visitas" : "No hay visitas registradas"}
                    renderExpandedContent={renderExpandedContent}
                    renderCustomActions={renderCustomActions}
                />
            ) : (
                <Calendar
                    events={visits}
                    onEventClick={(visit) => handleEdit(visit)}
                    onDateClick={(date) => {
                        // Abrir modal de crear visita con fecha pre-seleccionada
                        console.log("Crear visita para:", date);
                    }}
                />
            )}

            {/* Modal Crear Visita */}
            {isCreateDialogOpen && (
                <VisitModal
                    isOpen={isCreateDialogOpen}
                    onClose={() => setIsCreateDialogOpen(false)}
                    onSave={handleCreateVisit}
                    title="Nueva Visita"
                    properties={properties}
                    workers={workers}
                />
            )}

            {/* Modal Editar Visita */}
            {isEditDialogOpen && editingItem && (
                <VisitModal
                    isOpen={isEditDialogOpen}
                    onClose={() => setIsEditDialogOpen(false)}
                    onSave={handleUpdateVisit}
                    title="Editar Visita"
                    initialData={editingItem}
                    properties={properties}
                    workers={workers}
                />
            )}
        </DashboardPageLayout>
    );
}
