"use client";

import { useEffect, useState, useCallback } from "react";
import DashboardPageLayout from "@/components/DashboardPageLayout";
import FilterBar from "@/components/FilterBar";
import ExpandableTable from "@/components/ExpandableTable";
import Icons from "@/components/Icons";
import usersService from "@/services/usersService";
import neighborhoodsService from "@/services/neighborhoodsService";
import { toast } from "react-toastify";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function UsuariosPage() {
    const [users, setUsers] = useState([]);
    const [neighborhoods, setNeighborhoods] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [orderBy, setOrderBy] = useState("email");
    const [orderDesc, setOrderDesc] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
    const [activeFilter, setActiveFilter] = useState(true);
    const [roleFilter, setRoleFilter] = useState(null);
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false);
    const [resetPasswordUser, setResetPasswordUser] = useState(null);

    // 🔹 Cargar barrios al inicio
    useEffect(() => {
        const loadNeighborhoods = async () => {
            try {
                const data = await neighborhoodsService.getAllNeighborhoods({ active: null });
                setNeighborhoods(data);
            } catch (error) {
                console.error("Error al cargar barrios:", error);
            }
        };
        loadNeighborhoods();
    }, []);

    // 🔹 Reusable fetch con parámetros
    const fetchUsers = useCallback(async () => {
        setIsLoading(true);
        setError(null);

        const params = {
            search: debouncedSearchTerm || undefined,
            active: activeFilter,
            role: roleFilter,
            skip: 0,
            limit: 100,
            order_by: orderBy || undefined,
            order_desc: orderDesc,
        };

        try {
            const data = await usersService.getAllUsers(params);
            setUsers(data);
        } catch (error) {
            console.error("❌ Error al cargar usuarios:", error);
            setError("Error al cargar usuarios");
            toast.error("Error al cargar usuarios");
            setUsers([]);
        } finally {
            setIsLoading(false);
        }
    }, [debouncedSearchTerm, activeFilter, roleFilter, orderBy, orderDesc]);

    // 🔹 Debounce del searchTerm
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 300);

        return () => clearTimeout(timer);
    }, [searchTerm]);

    // 🔹 Carga inicial y actualizaciones
    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    // 🔹 Crear usuario
    const handleCreateUser = async (formData) => {
        try {
            await usersService.createUser(formData);
            toast.success("Usuario creado exitosamente");
            setIsCreateDialogOpen(false);
            await fetchUsers();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al crear usuario";
            toast.error(backendMessage);
            console.error("Error al crear usuario:", error);
        }
    };

    // 🔹 Actualizar usuario
    const handleUpdateUser = async (updatedData) => {
        try {
            await usersService.updateUser(updatedData.id, updatedData);
            toast.success("Usuario actualizado exitosamente");
            setIsEditDialogOpen(false);
            await fetchUsers();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al actualizar usuario";
            toast.error(backendMessage);
            console.error("Error al actualizar usuario:", error);
        }
    };

    // 🔹 Cambiar estado activo/inactivo (soft-delete)
    const handleToggleActive = async (user) => {
        const newActiveState = !user.active;
        const action = newActiveState ? "activar" : "desactivar";

        if (!confirm(`¿Está seguro que desea ${action} el usuario "${user.email}"?`)) {
            return;
        }

        try {
            await usersService.updateUser(user.id, {
                ...user,
                active: newActiveState
            });
            toast.success(`Usuario ${newActiveState ? "activado" : "desactivado"} exitosamente`);
            await fetchUsers();
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                `Error al ${action} usuario`;
            toast.error(backendMessage);
            console.error(`Error al ${action} usuario:`, error);
        }
    };

    // 🔹 Reset password
    const handleResetPassword = async (userId, newPassword) => {
        try {
            await usersService.resetUserPassword(userId, newPassword);
            toast.success("Contraseña restablecida exitosamente");
            setIsResetPasswordModalOpen(false);
            setResetPasswordUser(null);
            await fetchUsers(); // Recargar lista para actualizar must_change_password
        } catch (error) {
            const backendMessage =
                error?.response?.data?.detail ||
                error?.response?.data?.message ||
                "Error al restablecer contraseña";
            toast.error(backendMessage);
            console.error("Error al restablecer contraseña:", error);
        }
    };

    const handleEdit = (user) => {
        setEditingItem(user);
        setIsEditDialogOpen(true);
    };

    const getRoleLabel = (role) => {
        const labels = {
            ADMIN: "Administrador",
            WORKER: "Trabajador",
            CLIENT: "Cliente"
        };
        return labels[role] || role;
    };

    const getRoleColor = (role) => {
        const colors = {
            ADMIN: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
            WORKER: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
            CLIENT: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
        };
        return colors[role] || "bg-gray-100 text-gray-800";
    };

    // 🔹 Columnas para ExpandableTable
    const columns = [
        {
            key: "email",
            label: "Email",
            sortable: true,
            render: (value) => <span className="font-medium">{value}</span>
        },
        {
            key: "first_name",
            label: "Nombre",
            sortable: false
        },
        {
            key: "last_name",
            label: "Apellido",
            sortable: false
        },
        {
            key: "role",
            label: "Rol",
            sortable: false,
            render: (value) => (
                <span className={`px-2 py-1 rounded-full text-xs ${getRoleColor(value)}`}>
                    {getRoleLabel(value)}
                </span>
            )
        },
        {
            key: "neighborhood.name",
            label: "Barrio",
            sortable: false,
            render: (value) => value || "-"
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
        },
        {
            key: "must_change_password",
            label: "Cambiar Pass",
            sortable: false,
            render: (value) => (
                <span className={`px-2 py-1 rounded-full text-xs ${value
                    ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                    : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                    }`}>
                    {value ? "Sí" : "No"}
                </span>
            )
        }
    ];

    // 🔹 Contenido expandido con todos los detalles
    const renderExpandedContent = (user) => (
        <div className="p-4 bg-gray-50 dark:bg-gray-900/50 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">ID</p>
                    <p className="font-medium dark:text-gray-100">{user.id}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Email</p>
                    <p className="font-medium dark:text-gray-100">{user.email}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Nombre</p>
                    <p className="font-medium dark:text-gray-100">{user.first_name}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Apellido</p>
                    <p className="font-medium dark:text-gray-100">{user.last_name}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Rol</p>
                    <span className={`inline-block px-2 py-1 rounded-full text-xs ${getRoleColor(user.role)}`}>
                        {getRoleLabel(user.role)}
                    </span>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Barrio</p>
                    <p className="font-medium dark:text-gray-100">{user.neighborhood?.name || "-"}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Fecha de Creación</p>
                    <p className="font-medium dark:text-gray-100">{new Date(user.created_at).toLocaleDateString()}</p>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Estado</p>
                    <span className={`inline-block px-2 py-1 rounded-full text-xs ${user.active
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                        }`}>
                        {user.active ? "Activo" : "Inactivo"}
                    </span>
                </div>
                <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Debe Cambiar Contraseña</p>
                    <span className={`inline-block px-2 py-1 rounded-full text-xs ${user.must_change_password
                        ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                        : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}>
                        {user.must_change_password ? "Sí" : "No"}
                    </span>
                </div>
            </div>
        </div>
    );

    // 🔹 Acciones personalizadas por fila
    const renderCustomActions = (user) => (
        <div className="flex gap-2">
            <button
                onClick={() => handleEdit(user)}
                className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                title="Editar"
            >
                <Icons.Edit className="h-4 w-4" />
            </button>
            <button
                onClick={() => {
                    setResetPasswordUser(user);
                    setIsResetPasswordModalOpen(true);
                }}
                className="p-2 text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/20 rounded"
                title="Restablecer Contraseña"
            >
                <Icons.Shield className="h-4 w-4" />
            </button>
            <button
                onClick={() => handleToggleActive(user)}
                className={`p-2 rounded ${user.active
                    ? "text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                    : "text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20"
                    }`}
                title={user.active ? "Desactivar" : "Activar"}
            >
                {user.active ? (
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
        },
        {
            type: "select",
            label: "Rol",
            value: roleFilter || "",
            onChange: (value) => setRoleFilter(value === "" ? null : value),
            options: [
                { label: "Todos los roles", value: "" },
                { label: "Administradores", value: "ADMIN" },
                { label: "Trabajadores", value: "WORKER" },
                { label: "Clientes", value: "CLIENT" }
            ]
        }
    ];

    return (
        <ProtectedRoute allowedRoles={['ADMIN']}>
            <DashboardPageLayout
                title="Usuarios"
                searchValue={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder="Buscar por email..."
                actionLabel="Nuevo Usuario"
                onActionClick={() => setIsCreateDialogOpen(true)}
                filters={<FilterBar filters={filters} />}
                error={error && !isLoading ? "Error al cargar Usuarios" : null}
                errorIcon={<Icons.Users className="h-12 w-12 text-red-500" />}
            >
                <ExpandableTable
                    data={users}
                    columns={columns}
                    isLoading={isLoading}
                    emptyMessage={searchTerm ? "No se encontraron usuarios" : "No hay usuarios registrados"}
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
                    rowClassName={(user) => !user.active ? "opacity-60" : ""}
                />

                {/* Modal Crear/Editar Usuario */}
                {(isCreateDialogOpen || isEditDialogOpen) && (
                    <UserModal
                        isOpen={isCreateDialogOpen || isEditDialogOpen}
                        onClose={() => {
                            setIsCreateDialogOpen(false);
                            setIsEditDialogOpen(false);
                            setEditingItem(null);
                        }}
                        onSave={editingItem ? handleUpdateUser : handleCreateUser}
                        title={editingItem ? "Editar Usuario" : "Nuevo Usuario"}
                        initialData={editingItem}
                        neighborhoods={neighborhoods}
                    />
                )}

                {/* Modal Reset Password */}
                {isResetPasswordModalOpen && resetPasswordUser && (
                    <ResetPasswordModal
                        isOpen={isResetPasswordModalOpen}
                        onClose={() => {
                            setIsResetPasswordModalOpen(false);
                            setResetPasswordUser(null);
                        }}
                        onSave={(newPassword) => handleResetPassword(resetPasswordUser.id, newPassword)}
                        userName={`${resetPasswordUser.first_name} ${resetPasswordUser.last_name}`}
                    />
                )}
            </DashboardPageLayout>
        </ProtectedRoute>
    );
}

// Componente Modal para Crear/Editar Usuario
function UserModal({ isOpen, onClose, onSave, title, initialData = null, neighborhoods }) {
    const [formData, setFormData] = useState({
        id: initialData?.id || null,
        email: initialData?.email || "",
        password: "",
        first_name: initialData?.first_name || "",
        last_name: initialData?.last_name || "",
        role: initialData?.role || "CLIENT",
        neighborhood_id: initialData?.neighborhood_id || null,
        active: initialData?.active ?? true,
        must_change_password: initialData?.must_change_password ?? true,
    });
    const [errors, setErrors] = useState({});

    const validate = () => {
        const newErrors = {};

        if (!formData.email.trim()) {
            newErrors.email = "El email es requerido";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = "El email no es válido";
        }

        if (!initialData && !formData.password) {
            newErrors.password = "La contraseña es requerida";
        }

        if (formData.password && formData.password.length < 8) {
            newErrors.password = "La contraseña debe tener al menos 8 caracteres";
        }

        if (!formData.first_name.trim()) {
            newErrors.first_name = "El nombre es requerido";
        }

        if (!formData.last_name.trim()) {
            newErrors.last_name = "El apellido es requerido";
        }

        // Barrio requerido solo para ADMIN y CLIENT (WORKER no tiene barrio, solo tareas)
        if ((formData.role === "ADMIN" || formData.role === "CLIENT") && !formData.neighborhood_id) {
            newErrors.neighborhood_id = "El barrio es requerido para este rol";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (validate()) {
            const dataToSend = { ...formData };
            if (initialData && !dataToSend.password) {
                delete dataToSend.password;
            }
            onSave(dataToSend);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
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
                            Email *
                        </label>
                        <input
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white ${errors.email
                                ? "border-red-500 focus:ring-red-500"
                                : "border-gray-300 dark:border-gray-600 focus:ring-blue-500"
                                }`}
                            placeholder="usuario@ejemplo.com"
                        />
                        {errors.email && (
                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.email}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            {initialData ? "Nueva Contraseña (dejar vacío para no cambiar)" : "Contraseña *"}
                        </label>
                        <input
                            type="password"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white ${errors.password
                                ? "border-red-500 focus:ring-red-500"
                                : "border-gray-300 dark:border-gray-600 focus:ring-blue-500"
                                }`}
                            placeholder="Mínimo 8 caracteres"
                        />
                        {errors.password && (
                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.password}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Nombre *
                        </label>
                        <input
                            type="text"
                            value={formData.first_name}
                            onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white ${errors.first_name
                                ? "border-red-500 focus:ring-red-500"
                                : "border-gray-300 dark:border-gray-600 focus:ring-blue-500"
                                }`}
                            placeholder="Nombre"
                        />
                        {errors.first_name && (
                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.first_name}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Apellido *
                        </label>
                        <input
                            type="text"
                            value={formData.last_name}
                            onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white ${errors.last_name
                                ? "border-red-500 focus:ring-red-500"
                                : "border-gray-300 dark:border-gray-600 focus:ring-blue-500"
                                }`}
                            placeholder="Apellido"
                        />
                        {errors.last_name && (
                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.last_name}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Rol *
                        </label>
                        <select
                            value={formData.role}
                            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                        >
                            <option value="ADMIN">Administrador</option>
                            <option value="WORKER">Trabajador</option>
                            <option value="CLIENT">Cliente</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Barrio {(formData.role === "ADMIN" || formData.role === "CLIENT") && "*"}
                        </label>
                        <select
                            value={formData.neighborhood_id}
                            onChange={(e) => setFormData({ ...formData, neighborhood_id: e.target.value ? parseInt(e.target.value) : null })}
                            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 dark:bg-gray-700 dark:text-white ${errors.neighborhood_id
                                ? "border-red-500 focus:ring-red-500"
                                : "border-gray-300 dark:border-gray-600 focus:ring-blue-500"
                                }`}
                        >
                            <option value="">
                                {formData.role === "WORKER" ? "Sin barrio (solo tareas asignadas)" : "Seleccionar barrio"}
                            </option>
                            {neighborhoods.map(neighborhood => (
                                <option key={neighborhood.id} value={neighborhood.id}>
                                    {neighborhood.name}
                                </option>
                            ))}
                        </select>
                        {errors.neighborhood_id && (
                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.neighborhood_id}</p>
                        )}
                        {formData.role === "WORKER" && (
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                Los trabajadores no tienen barrio asignado. Solo se les asignan tareas específicas.
                            </p>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="must_change_password"
                            checked={formData.must_change_password}
                            onChange={(e) => setFormData({ ...formData, must_change_password: e.target.checked })}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <label htmlFor="must_change_password" className="text-sm text-gray-700 dark:text-gray-300">
                            Debe cambiar contraseña en el próximo inicio de sesión
                        </label>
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

// Componente Modal para Reset Password
function ResetPasswordModal({ isOpen, onClose, onSave, userName }) {
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = (e) => {
        e.preventDefault();

        if (newPassword.length < 8) {
            setError("La contraseña debe tener al menos 8 caracteres");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("Las contraseñas no coinciden");
            return;
        }

        onSave(newPassword);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md mx-4">
                <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                        Restablecer Contraseña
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
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        Restablecer contraseña para: <strong className="dark:text-white">{userName}</strong>
                    </p>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Nueva Contraseña
                        </label>
                        <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => {
                                setNewPassword(e.target.value);
                                setError("");
                            }}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                            placeholder="Mínimo 8 caracteres"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Confirmar Contraseña
                        </label>
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => {
                                setConfirmPassword(e.target.value);
                                setError("");
                            }}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                            placeholder="Confirmar contraseña"
                        />
                    </div>

                    {error && (
                        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                    )}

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
                            className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                        >
                            Restablecer
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
