"use client";

import { useState, useEffect } from "react";
import Icons from "./Icons";
import { motion, AnimatePresence } from "framer-motion";
import ImagePreviewModal from "./ImagePreviewModal";
import api from "@/services/api";

export default function TaskModal({
    isOpen,
    onClose,
    onSave,
    title,
    initialData = null,
    visits = []
}) {
    const [formData, setFormData] = useState({
        description: "",
        visit_id: "",
        worker_id: "",
        is_extra: false,
        cost: "",
        photo_url: "",
        status: "DRAFT"
    });

    const [errors, setErrors] = useState({});
    const [workers, setWorkers] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [imagePreviewOpen, setImagePreviewOpen] = useState(false);
    const [uploading, setUploading] = useState(false);

    // Cargar workers al abrir el modal
    useEffect(() => {
        if (isOpen) {
            fetchWorkers();
        }
    }, [isOpen]);

    // Rellenar formulario si hay datos iniciales
    useEffect(() => {
        if (initialData) {
            setFormData({
                id: initialData.id,
                description: initialData.description || "",
                visit_id: initialData.visit_id?.toString() || initialData.visit?.id?.toString() || "",
                worker_id: initialData.worker_id?.toString() || "",
                is_extra: initialData.is_extra || false,
                cost: initialData.cost ? (initialData.cost / 100).toFixed(2) : "",
                photo_url: initialData.photo_url || "",
                status: initialData.status || "DRAFT"
            });
        } else {
            setFormData({
                description: "",
                visit_id: "",
                worker_id: "",
                is_extra: false,
                cost: "",
                photo_url: "",
                status: "DRAFT"
            });
        }
        setErrors({});
    }, [initialData, isOpen]);

    const fetchWorkers = async () => {
        try {
            const response = await api.get('/users?role=WORKER');
            setWorkers(response.data || []);
        } catch (error) {
            console.error('Error fetching workers:', error);
        }
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value
        }));
        // Limpiar error al editar
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: null }));
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.description?.trim()) {
            newErrors.description = "La descripción es requerida";
        }

        if (!formData.worker_id) {
            newErrors.worker_id = "El trabajador es requerido";
        }

        // Si no es extra, requiere visita
        if (!formData.is_extra && !formData.visit_id) {
            newErrors.visit_id = "La visita es requerida para tareas programadas";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validar tipo
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            alert('Formato no permitido. Solo JPG, PNG o WebP');
            return;
        }

        // Validar tamaño (5MB)
        if (file.size > 5 * 1024 * 1024) {
            alert('La imagen no puede superar 5MB');
            return;
        }

        setUploading(true);

        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await api.post('/cloudinary/upload', formData);

            setFormData(prev => ({
                ...prev,
                photo_url: response.data.url
            }));
        } catch (error) {
            console.error('Error uploading image:', error);
            alert('Error al subir la imagen');
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setIsSubmitting(true);

        try {
            const dataToSend = {
                ...formData,
                visit_id: formData.visit_id ? parseInt(formData.visit_id) : null,
                worker_id: parseInt(formData.worker_id),
                cost: formData.cost ? Math.round(parseFloat(formData.cost) * 100) : null,
                photo_url: formData.photo_url || null
            };

            await onSave(dataToSend);
        } catch (error) {
            console.error("Error en submit:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                {/* Backdrop */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-black/70 backdrop-blur-md"
                />

                {/* Modal */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="relative bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
                >
                    {/* Header */}
                    <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between z-10">
                        <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                            <Icons.Clipboard className="h-5 w-5" />
                            {title}
                        </h2>
                        <button
                            onClick={onClose}
                            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                        >
                            <Icons.X className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="p-6 space-y-4">
                        {/* Descripción */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Descripción *
                            </label>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                rows={3}
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.description ? "border-red-500" : "border-gray-300"
                                    }`}
                                placeholder="Describe la tarea..."
                            />
                            {errors.description && (
                                <p className="mt-1 text-sm text-red-600">{errors.description}</p>
                            )}
                        </div>

                        {/* Trabajador Asignado */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Trabajador Asignado *
                            </label>
                            <select
                                name="worker_id"
                                value={formData.worker_id}
                                onChange={handleChange}
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.worker_id ? "border-red-500" : "border-gray-300"
                                    }`}
                            >
                                <option value="">Seleccionar trabajador</option>
                                {workers.map(worker => (
                                    <option key={worker.id} value={worker.id}>
                                        {worker.first_name} {worker.last_name}
                                    </option>
                                ))}
                            </select>
                            {errors.worker_id && (
                                <p className="mt-1 text-sm text-red-600">{errors.worker_id}</p>
                            )}
                        </div>

                        {/* Costo (opcional) */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Costo Estimado (opcional)
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400">$</span>
                                <input
                                    type="number"
                                    name="cost"
                                    value={formData.cost}
                                    onChange={handleChange}
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    className="w-full pl-7 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                                />
                            </div>
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                El costo es opcional. Ejemplo: 2500.00 para $2,500
                            </p>
                        </div>

                        {/* Tarea Extra */}
                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                id="is_extra"
                                name="is_extra"
                                checked={formData.is_extra}
                                onChange={handleChange}
                                className="h-4 w-4 text-blue-600 rounded focus:ring-blue-500"
                            />
                            <label htmlFor="is_extra" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                Es una tarea extra (sin visita asociada)
                            </label>
                        </div>

                        {/* Visita (solo si no es extra) */}
                        {!formData.is_extra && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Visita Asociada *
                                </label>
                                <select
                                    name="visit_id"
                                    value={formData.visit_id}
                                    onChange={handleChange}
                                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.visit_id ? "border-red-500" : "border-gray-300"
                                        }`}
                                >
                                    <option value="">Seleccionar visita</option>
                                    {visits.map(visit => (
                                        <option key={visit.id} value={visit.id}>
                                            {visit.property?.address} - {new Date(visit.scheduled_date).toLocaleDateString()}
                                            {visit.property?.neighborhood?.name ? ` (${visit.property.neighborhood.name})` : ''}
                                        </option>
                                    ))}
                                </select>
                                {errors.visit_id && (
                                    <p className="mt-1 text-sm text-red-600">{errors.visit_id}</p>
                                )}
                            </div>
                        )}

                        {/* Información de la visita/propiedad cuando se está editando */}
                        {initialData && initialData.visit && (
                            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg space-y-2">
                                <h4 className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
                                    <Icons.MapPin className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                                    Información de la Propiedad
                                </h4>
                                <div className="text-sm space-y-1 text-gray-700 dark:text-gray-300">
                                    {initialData.visit.property?.address && (
                                        <p><strong>Dirección:</strong> {initialData.visit.property.address}</p>
                                    )}
                                    {initialData.visit.property?.lot_number && (
                                        <p><strong>Lote:</strong> {initialData.visit.property.lot_number}</p>
                                    )}
                                    {initialData.visit.property?.neighborhood?.name && (
                                        <p><strong>Barrio:</strong> {initialData.visit.property.neighborhood.name}</p>
                                    )}
                                    {initialData.visit.worker && (
                                        <p><strong>Trabajador:</strong> {initialData.visit.worker.first_name} {initialData.visit.worker.last_name}</p>
                                    )}
                                    {initialData.visit.scheduled_date && (
                                        <p><strong>Fecha visita:</strong> {new Date(initialData.visit.scheduled_date).toLocaleDateString()}</p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Foto */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                Foto de la Tarea
                            </label>

                            {/* Input de archivo */}
                            <input
                                type="file"
                                accept="image/jpeg,image/jpg,image/png,image/webp"
                                onChange={handleImageUpload}
                                disabled={uploading}
                                className="hidden"
                                id="photo-upload"
                            />

                            <label
                                htmlFor="photo-upload"
                                className={`w-full px-4 py-3 border-2 border-dashed rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer ${uploading
                                    ? 'border-gray-300 bg-gray-50 cursor-not-allowed'
                                    : 'border-gray-300 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400 bg-white dark:bg-gray-700'
                                    }`}
                            >
                                {uploading ? (
                                    <>
                                        <div className="h-5 w-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                                        <span className="text-gray-600 dark:text-gray-400">Subiendo...</span>
                                    </>
                                ) : (
                                    <>
                                        <Icons.Upload className="h-5 w-5 text-gray-700 dark:text-gray-300" />
                                        <span className="text-gray-700 dark:text-gray-300">
                                            {formData.photo_url ? 'Cambiar Foto' : 'Subir Foto'}
                                        </span>
                                    </>
                                )}
                            </label>

                            <p className="mt-1 text-xs text-gray-500">JPG, PNG o WebP. Máximo 5MB</p>

                            {/* Preview de la imagen */}
                            {formData.photo_url && !uploading && (
                                <div className="mt-3 space-y-2">
                                    <div className="relative rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                                        <img
                                            src={formData.photo_url}
                                            alt="Preview"
                                            className="w-full h-48 object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setFormData(prev => ({ ...prev, photo_url: '' }))}
                                            className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors shadow-lg"
                                            title="Eliminar foto"
                                        >
                                            <Icons.X className="h-4 w-4" />
                                        </button>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setImagePreviewOpen(true)}
                                        className="w-full px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors flex items-center justify-center gap-2"
                                    >
                                        <Icons.Eye className="h-4 w-4" />
                                        Ver en Pantalla Completa
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Estado */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Estado
                            </label>
                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                            >
                                <option value="DRAFT">Borrador</option>
                                <option value="PENDING">Pendiente de Aprobación</option>
                                <option value="APPROVED">Aprobada</option>
                                <option value="REJECTED">Rechazada</option>
                                <option value="COMPLETED">Completada</option>
                            </select>
                        </div>

                        {/* Botones */}
                        <div className="flex gap-3 pt-4">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                            >
                                {isSubmitting ? (
                                    <>
                                        <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        Guardando...
                                    </>
                                ) : (
                                    <>
                                        <Icons.Save className="h-4 w-4" />
                                        {initialData ? "Actualizar" : "Crear"}
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </motion.div>
            </div>

            {/* Modal de Preview de Imagen */}
            {imagePreviewOpen && formData.photo_url && (
                <ImagePreviewModal
                    isOpen={imagePreviewOpen}
                    onClose={() => setImagePreviewOpen(false)}
                    imageUrl={formData.photo_url}
                    title="Vista Previa de Imagen"
                />
            )}
        </AnimatePresence>
    );
}
