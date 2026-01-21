"use client";

import { useEffect, useState, useCallback } from "react";
import DashboardPageLayout from "@/components/DashboardPageLayout";
import ExpandableTable from "@/components/ExpandableTable";
import FilterBar from "@/components/FilterBar";
import Icons from "@/components/Icons";
import neighborhoodsService from "@/services/neighborhoodsService";
import { toast } from "react-toastify";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function BarriosPage() {
    const [neighborhoods, setNeighborhoods] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [orderBy, setOrderBy] = useState("name");
    const [orderDesc, setOrderDesc] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
    const [activeFilter, setActiveFilter] = useState(true);
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);

    // 🔹 Reusable fetch con parámetros
    const fetchNeighborhoods = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        const params = {
            search: debouncedSearchTerm || undefined,
            active: activeFilter,
            skip: 0,
            limit: 100,
            order_by: orderBy || undefined,
            order_desc: orderDesc,
        };

        try {
            const data = await neighborhoodsService.getAllNeighborhoods(params);
            setNeighborhoods(data);
        } catch (error) {
            console.error("❌ Error al cargar barrios:", error);
            setError("Error al cargar barrios");
            toast.error("Error al cargar barrios");
            setNeighborhoods([]);
        } finally {
            setIsLoading(false);
        }
    }, [debouncedSearchTerm, activeFilter, orderBy, orderDesc]);

    // 🔹 Debounce del searchTerm
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 300);

        return () => clearTimeout(timer);
    }, [searchTerm]);

    // 🔹 Carga inicial y actualizaciones
    useEffect(() => {
        fetchNeighborhoods();
    }, [fetchNeighborhoods]);

    // 🔹 Crear barrio
    const handleCreateNeighborhood = async (formData) => {
        try {
            await neighborhoodsService.createNeighborhood(formData);
            toast.success("Barrio creado exitosamente");
            setIsCreateDialogOpen(false);
            await fetchNeighborhoods();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al crear barrio";
            toast.error(backendMessage);
            console.error("Error al crear barrio:", error);
        }
    };

    // 🔹 Actualizar barrio
    const handleUpdateNeighborhood = async (updatedData) => {
        try {
            await neighborhoodsService.updateNeighborhood(updatedData.id, updatedData);
            toast.success("Barrio actualizado exitosamente");
            setIsEditDialogOpen(false);
            await fetchNeighborhoods();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al actualizar barrio";
            toast.error(backendMessage);
            console.error("Error al actualizar barrio:", error);
        }
    };

    // 🔹 Cambiar estado activo/inactivo (soft-delete)
    const handleToggleActive = async (neighborhood) => {
        const newActiveState = !neighborhood.active;
        const action = newActiveState ? "activar" : "desactivar";

        if (!confirm(`¿Está seguro que desea ${action} el barrio "${neighborhood.name}"?`)) {
            return;
        }

        try {
            await neighborhoodsService.updateNeighborhood(neighborhood.id, {
                ...neighborhood,
                active: newActiveState
            });
            toast.success(`Barrio ${newActiveState ? "activado" : "desactivado"} exitosamente`);
            await fetchNeighborhoods();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                `Error al ${action} barrio`;
            toast.error(backendMessage);
            console.error(`Error al ${action} barrio:`, error);
        }
    };

    const handleEdit = (neighborhood) => {
        setEditingItem(neighborhood);
        setIsEditDialogOpen(true);
    };

    // 🔹 Columnas para ExpandableTable
    const columns = [
        {
            key: "name",
            label: "Nombre",
            sortable: true,
            render: (value) => <span className="font-medium">{value}</span>
        },
        {
            key: "city",
            label: "Ciudad",
            sortable: true,
            render: (value) => value || "-"
        },
        {
            key: "address",
            label: "Dirección",
            sortable: false,
            render: (value) => value || "-"
        },
        {
            key: "phone",
            label: "Teléfono",
            sortable: false,
            render: (value) => value || "-"
        },
        {
            key: "created_at",
            label: "Creación",
            sortable: true,
            render: (value) => new Date(value).toLocaleDateString()
        },
        {
            key: "active",
            label: "Estado",
            sortable: false,
            render: (value) => (
                <span className={`px-2 py-1 rounded-full text-xs ${value
                    ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                    : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                    }`}>
                    {value ? "Activo" : "Inactivo"}
                </span>
            )
        }
    ];

    // 🔹 Contenido expandido con todos los detalles
    const renderExpandedContent = (neighborhood) => (
        <div className="p-4 bg-gray-50 dark:bg-gray-900/50 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">ID</p>
                    <p className="font-medium">{neighborhood.id}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Nombre</p>
                    <p className="font-medium">{neighborhood.name}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Dirección</p>
                    <p className="font-medium">{neighborhood.address || "-"}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Ciudad</p>
                    <p className="font-medium">{neighborhood.city || "-"}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Teléfono</p>
                    <p className="font-medium">{neighborhood.phone || "-"}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Fecha de Creación</p>
                    <p className="font-medium">{new Date(neighborhood.created_at).toLocaleDateString()}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Estado</p>
                    <span className={`inline-block px-2 py-1 rounded-full text-xs ${neighborhood.active
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                        }`}>
                        {neighborhood.active ? "Activo" : "Inactivo"}
                    </span>
                </div>
            </div>
        </div>
    );

    // 🔹 Acciones personalizadas por fila
    const renderCustomActions = (neighborhood) => (
        <div className="flex gap-2">
            <button
                onClick={() => handleEdit(neighborhood)}
                className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                title="Editar"
            >
                <Icons.Edit className="h-4 w-4" />
            </button>
            <button
                onClick={() => handleToggleActive(neighborhood)}
                className={`p-2 rounded ${neighborhood.active
                    ? "text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                    : "text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20"
                    }`}
                title={neighborhood.active ? "Desactivar" : "Activar"}
            >
                {neighborhood.active ? (
                    <Icons.X className="h-4 w-4" />
                ) : (
                    <Icons.Check className="h-4 w-4" />
                )}
            </button>
        </div>
    );

    // 🔹 Configuración de filtros
    const filters = [
        {
            type: "select",
            label: "Estado",
            value: activeFilter === null ? "all" : activeFilter ? "active" : "inactive",
            onChange: (value) => {
                if (value === "all") setActiveFilter(null);
                else if (value === "active") setActiveFilter(true);
                else setActiveFilter(false);
            },
            options: [
                { label: "Todos", value: "all" },
                { label: "Activos", value: "active" },
                { label: "Inactivos", value: "inactive" }
            ]
        }
    ];

    return (
        <ProtectedRoute allowedRoles={['ADMIN']}>
            <DashboardPageLayout
                title="Barrios"
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder="Buscar por nombre, dirección o ciudad..."
                searchLabel="Buscar"
                actionLabel="Nuevo Barrio"
                onActionClick={() => setIsCreateDialogOpen(true)}
                filters={<FilterBar filters={filters} />}
                error={error ? "Error al cargar Barrios" : null}
                errorIcon={<Icons.MapPin className="h-12 w-12 text-red-500 mx-auto mb-4" />}
            >
                <ExpandableTable
                    data={neighborhoods}
                    columns={columns}
                    isLoading={isLoading}
                    emptyMessage={searchTerm ? "No se encontraron barrios" : "No hay barrios registrados"}
                    renderExpandedContent={renderExpandedContent}
                    renderCustomActions={renderCustomActions}
                    orderBy={orderBy}
                    orderDesc={orderDesc}
                    onOrderChange={(field) => {
                        if (orderBy === field) {
                            setOrderDesc(!orderDesc);
                        } else {
                            setOrderBy(field);
                            setOrderDesc(false);
                        }
                    }}
                    rowClassName={(neighborhood) => !neighborhood.active ? "opacity-60" : ""}
                />

                {/* Modal Crear Barrio */}
                {isCreateDialogOpen && (
                    <NeighborhoodModal
                        isOpen={isCreateDialogOpen}
                        onClose={() => setIsCreateDialogOpen(false)}
                        onSave={handleCreateNeighborhood}
                        title="Nuevo Barrio"
                    />
                )}

                {/* Modal Editar Barrio */}
                {isEditDialogOpen && editingItem && (
                    <NeighborhoodModal
                        isOpen={isEditDialogOpen}
                        onClose={() => setIsEditDialogOpen(false)}
                        onSave={handleUpdateNeighborhood}
                        title="Editar Barrio"
                        initialData={editingItem}
                    />
                )}
            </DashboardPageLayout>
        </ProtectedRoute>
    );
}

// Componente Modal para Crear/Editar Barrio
function NeighborhoodModal({ isOpen, onClose, onSave, title, initialData = null }) {
    const [formData, setFormData] = useState({
        id: initialData?.id || null,
        name: initialData?.name || "",
        address: initialData?.address || "",
        city: initialData?.city || "",
        phone: initialData?.phone || "",
    });
    const [errors, setErrors] = useState({});

    const validate = () => {
        const newErrors = {};
        if (!formData.name.trim()) {
            newErrors.name = "El nombre es requerido";
        } else if (formData.name.length < 3) {
            newErrors.name = "El nombre debe tener al menos 3 caracteres";
        }
        if (formData.phone && !/^[0-9+\-\s()]+$/.test(formData.phone)) {
            newErrors.phone = "El teléfono solo debe contener números, espacios y símbolos +,-,(),";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (validate()) {
            onSave(formData);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50">
            <div className="bg-card rounded-lg shadow-xl w-full max-w-md mx-4">
                <div className="flex items-center justify-between p-6 border-b border-border">
                    <h3 className="text-xl font-semibold text-foreground">
                        {title}
                    </h3>
                    <button
                        onClick={onClose}
                        className="text-muted-foreground hover:text-foreground"
                    >
                        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Nombre del Barrio *
                        </label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white ${errors.name
                                ? "border-red-500 focus:ring-red-500"
                                : "border-gray-300 dark:border-gray-600 focus:ring-blue-500"
                                }`}
                            placeholder="Ej: Barrio Norte"
                        />
                        {errors.name && (
                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.name}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Dirección
                        </label>
                        <input
                            type="text"
                            value={formData.address}
                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                            placeholder="Ej: Av. Principal 123"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Ciudad
                        </label>
                        <input
                            type="text"
                            value={formData.city}
                            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                            placeholder="Ej: Buenos Aires"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Teléfono
                        </label>
                        <input
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white ${errors.phone
                                ? "border-red-500 focus:ring-red-500"
                                : "border-gray-300 dark:border-gray-600 focus:ring-blue-500"
                                }`}
                            placeholder="Ej: +54 11 1234-5678"
                        />
                        {errors.phone && (
                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.phone}</p>
                        )}
                    </div>

                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            {initialData ? "Actualizar" : "Crear"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
