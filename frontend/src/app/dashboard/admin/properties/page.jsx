"use client";

import { useEffect, useState, useCallback } from "react";
import DashboardPageLayout from "@/components/DashboardPageLayout";
import FilterBar from "@/components/FilterBar";
import ExpandableTable from "@/components/ExpandableTable";
import Icons from "@/components/Icons";
import propertiesService from "@/services/propertiesService";
import usersService from "@/services/usersService";
import neighborhoodsService from "@/services/neighborhoodsService";
import { toast } from "react-toastify";

export default function PropiedadesPage() {
    const [properties, setProperties] = useState([]);
    const [users, setUsers] = useState([]);
    const [neighborhoods, setNeighborhoods] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [orderBy, setOrderBy] = useState("lot_number");
    const [orderDesc, setOrderDesc] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
    const [neighborhoodFilter, setNeighborhoodFilter] = useState(null);
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);

    // 🔹 Cargar usuarios y barrios al inicio
    useEffect(() => {
        const loadData = async () => {
            try {
                const [usersData, neighborhoodsData] = await Promise.all([
                    usersService.getAllUsers({ active: null, role: "CLIENT" }),
                    neighborhoodsService.getAllNeighborhoods({ active: null })
                ]);
                setUsers(usersData);
                setNeighborhoods(neighborhoodsData);
            } catch (error) {
                console.error("Error al cargar datos iniciales:", error);
            }
        };
        loadData();
    }, []);

    // 🔹 Reusable fetch con parámetros
    const fetchProperties = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        try {
            const data = await propertiesService.getAllProperties();

            // Filtrar por búsqueda y estado activo
            let filtered = data;

            if (debouncedSearchTerm) {
                const searchLower = debouncedSearchTerm.toLowerCase();
                filtered = filtered.filter(prop =>
                    prop.lot_number?.toLowerCase().includes(searchLower) ||
                    prop.address?.toLowerCase().includes(searchLower) ||
                    prop.block_number?.toLowerCase().includes(searchLower)
                );
            }

            if (neighborhoodFilter !== null) {
                filtered = filtered.filter(prop => prop.neighborhood_id === parseInt(neighborhoodFilter));
            }

            setProperties(filtered);
        } finally {
            setIsLoading(false);
        }
    }, [debouncedSearchTerm, neighborhoodFilter]);

    // 🔹 Debounce del searchTerm
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 300);

        return () => clearTimeout(timer);
    }, [searchTerm]);

    // 🔹 Carga inicial y actualizaciones
    useEffect(() => {
        fetchProperties();
    }, [fetchProperties]);

    // 🔹 Crear propiedad
    const handleCreateProperty = async (formData) => {
        try {
            await propertiesService.createProperty(formData);
            toast.success("Propiedad creada exitosamente");
            setIsCreateDialogOpen(false);
            await fetchProperties();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al crear propiedad";
            toast.error(backendMessage);
            console.error("Error al crear propiedad:", error);
        }
    };

    // 🔹 Actualizar propiedad
    const handleUpdateProperty = async (updatedData) => {
        try {
            await propertiesService.updateProperty(updatedData.id, updatedData);
            toast.success("Propiedad actualizada exitosamente");
            setIsEditDialogOpen(false);
            await fetchProperties();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al actualizar propiedad";
            toast.error(backendMessage);
            console.error("Error al actualizar propiedad:", error);
        }
    };

    const handleEdit = (property) => {
        setEditingItem(property);
        setIsEditDialogOpen(true);
    };

    // Columnas para ExpandableTable
    const columns = [
        {
            key: "lot_number",
            label: "Lote",
            sortable: true,
            render: (value) => <span className="font-medium">{value}</span>
        },
        {
            key: "block_number",
            label: "Manzana",
            sortable: true,
            render: (value) => value || "-"
        },
        {
            key: "address",
            label: "Dirección",
            sortable: true,
            render: (value) => value || "-"
        },
        {
            key: "owner.email",
            label: "Propietario",
            sortable: false,
            render: (value, item) => {
                if (item.owner) {
                    return `${item.owner.first_name} ${item.owner.last_name}`;
                }
                return "Sin asignar";
            }
        },
        {
            key: "neighborhood.name",
            label: "Barrio",
            sortable: false,
            render: (value) => value || "-"
        }
    ];

    // Contenido expandido
    const renderExpandedContent = (property) => (
        <div className="bg-muted/50 border-t border-border p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase">ID</p>
                    <p className="text-sm text-foreground font-medium mt-1">{property.id}</p>
                </div>
                <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase">Lote</p>
                    <p className="text-sm text-foreground font-medium mt-1">{property.lot_number}</p>
                </div>
                <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase">Manzana</p>
                    <p className="text-sm text-foreground font-medium mt-1">{property.block_number || "-"}</p>
                </div>
                <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase">Dirección</p>
                    <p className="text-sm text-foreground font-medium mt-1">{property.address || "-"}</p>
                </div>
                <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase">Propietario</p>
                    <p className="text-sm text-foreground font-medium mt-1">
                        {property.owner ? `${property.owner.first_name} ${property.owner.last_name}` : "Sin asignar"}
                    </p>
                </div>
                <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase">Email</p>
                    <p className="text-sm text-foreground font-medium mt-1">{property.owner?.email || "-"}</p>
                </div>
                <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase">Barrio</p>
                    <p className="text-sm text-foreground font-medium mt-1">{property.neighborhood?.name || "-"}</p>
                </div>
                <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase">Creación</p>
                    <p className="text-sm text-foreground font-medium mt-1">{new Date(property.created_at).toLocaleDateString()}</p>
                </div>
            </div>
        </div>
    );

    // Acciones personalizadas
    const renderCustomActions = (property) => (
        <div className="flex gap-2">
            <button
                onClick={() => handleEdit(property)}
                className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                title="Editar"
            >
                <Icons.Edit className="h-4 w-4" />
            </button>
        </div>
    );

    // 🔹 Configuración de filtros
    const filters = [
        {
            type: "select",
            label: "Barrio",
            value: neighborhoodFilter || "",
            onChange: (value) => setNeighborhoodFilter(value === "" ? null : value),
            options: [
                { label: "Todos los barrios", value: "" },
                ...neighborhoods.map(neighborhood => ({
                    label: neighborhood.name,
                    value: neighborhood.id.toString()
                }))
            ]
        }
    ];


    return (
        <DashboardPageLayout
            title="Propiedades"
            searchValue={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Buscar por lote, dirección o propietario..."
            actionLabel="Nueva Propiedad"
            onActionClick={() => setIsCreateDialogOpen(true)}
            filters={<FilterBar filters={filters} />}
            error={error ? "Error al cargar Propiedades" : null}
            errorIcon={<Icons.MapPin className="h-12 w-12 text-red-500 mx-auto mb-4" />}
        >
            <ExpandableTable
                data={properties}
                columns={columns}
                isLoading={isLoading}
                emptyMessage={searchTerm ? "No se encontraron propiedades" : "No hay propiedades registradas"}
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
            />

            {/* Modal Crear Propiedad */}
            {isCreateDialogOpen && (
                <PropertyModal
                    isOpen={isCreateDialogOpen}
                    onClose={() => setIsCreateDialogOpen(false)}
                    onSave={handleCreateProperty}
                    title="Nueva Propiedad"
                    users={users}
                    neighborhoods={neighborhoods}
                />
            )}

            {/* Modal Editar Propiedad */}
            {isEditDialogOpen && editingItem && (
                <PropertyModal
                    isOpen={isEditDialogOpen}
                    onClose={() => setIsEditDialogOpen(false)}
                    onSave={handleUpdateProperty}
                    title="Editar Propiedad"
                    initialData={editingItem}
                    users={users}
                    neighborhoods={neighborhoods}
                />
            )}
        </DashboardPageLayout>
    );
}

// Componente Modal para Crear/Editar Propiedad
function PropertyModal({ isOpen, onClose, onSave, title, initialData = null, users, neighborhoods }) {
    const [formData, setFormData] = useState({
        id: initialData?.id || null,
        lot_number: initialData?.lot_number || "",
        block_number: initialData?.block_number || "",
        address: initialData?.address || "",
        owner_id: initialData?.owner_id || "",
        neighborhood_id: initialData?.neighborhood_id || "",
    });
    const [errors, setErrors] = useState({});

    const validate = () => {
        const newErrors = {};
        if (!formData.lot_number.trim()) {
            newErrors.lot_number = "El número de lote es requerido";
        }
        if (!formData.owner_id) {
            newErrors.owner_id = "El propietario es requerido";
        }
        if (!formData.neighborhood_id) {
            newErrors.neighborhood_id = "El barrio es requerido";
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
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md mx-4">
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                        {title}
                    </h3>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
                    >
                        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Número de Lote *
                        </label>
                        <input
                            type="text"
                            value={formData.lot_number}
                            onChange={(e) => setFormData({ ...formData, lot_number: e.target.value })}
                            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white ${errors.lot_number
                                ? "border-red-500 focus:ring-red-500"
                                : "border-gray-300 dark:border-gray-600 focus:ring-blue-500"
                                }`}
                            placeholder="Ej: 1"
                        />
                        {errors.lot_number && (
                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.lot_number}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Manzana
                        </label>
                        <input
                            type="text"
                            value={formData.block_number}
                            onChange={(e) => setFormData({ ...formData, block_number: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                            placeholder="Ej: A"
                        />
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
                            Propietario *
                        </label>
                        <select
                            value={formData.owner_id}
                            onChange={(e) => setFormData({ ...formData, owner_id: parseInt(e.target.value) })}
                            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white ${errors.owner_id
                                ? "border-red-500 focus:ring-red-500"
                                : "border-gray-300 dark:border-gray-600 focus:ring-blue-500"
                                }`}
                        >
                            <option value="">Seleccionar propietario</option>
                            {users.map(user => (
                                <option key={user.id} value={user.id}>
                                    {user.first_name} {user.last_name} ({user.email})
                                </option>
                            ))}
                        </select>
                        {errors.owner_id && (
                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.owner_id}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Barrio *
                        </label>
                        <select
                            value={formData.neighborhood_id}
                            onChange={(e) => setFormData({ ...formData, neighborhood_id: parseInt(e.target.value) })}
                            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white ${errors.neighborhood_id
                                ? "border-red-500 focus:ring-red-500"
                                : "border-gray-300 dark:border-gray-600 focus:ring-blue-500"
                                }`}
                        >
                            <option value="">Seleccionar barrio</option>
                            {neighborhoods.map(neighborhood => (
                                <option key={neighborhood.id} value={neighborhood.id}>
                                    {neighborhood.name}
                                </option>
                            ))}
                        </select>
                        {errors.neighborhood_id && (
                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.neighborhood_id}</p>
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
