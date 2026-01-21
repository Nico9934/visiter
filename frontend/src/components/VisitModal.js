"use client";

import { useState, useEffect } from "react";
import Icons from "./Icons";
import { motion, AnimatePresence } from "framer-motion";

export default function VisitModal({
    isOpen,
    onClose,
    onSave,
    title,
    initialData = null,
    properties = [],
    workers = []
}) {
    const [formData, setFormData] = useState({
        property_id: "",
        worker_id: "",
        scheduled_date: "",
        status: "PLANNED"
    });

    const [errors, setErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Rellenar formulario si hay datos iniciales
    useEffect(() => {
        if (initialData) {
            // Convertir la fecha del servidor a formato local para el input datetime-local
            let localDateTimeValue = "";
            if (initialData.scheduled_date) {
                const date = new Date(initialData.scheduled_date);
                // Formatear como YYYY-MM-DDTHH:MM en hora local
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                const hours = String(date.getHours()).padStart(2, '0');
                const minutes = String(date.getMinutes()).padStart(2, '0');
                localDateTimeValue = `${year}-${month}-${day}T${hours}:${minutes}`;
            }

            setFormData({
                id: initialData.id,
                property_id: initialData.property_id?.toString() || "",
                worker_id: initialData.worker_id?.toString() || "",
                scheduled_date: localDateTimeValue,
                status: initialData.status || "PLANNED"
            });
        } else {
            // Cuando es nuevo, poner la fecha de hoy por defecto
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const todayDateTime = `${year}-${month}-${day}T${hours}:${minutes}`;

            setFormData({
                property_id: "",
                worker_id: "",
                scheduled_date: todayDateTime,
                status: "PLANNED"
            });
        }
        setErrors({});
    }, [initialData, isOpen]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        // Limpiar error al editar
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: null }));
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.property_id) {
            newErrors.property_id = "La propiedad es requerida";
        }

        if (!formData.worker_id) {
            newErrors.worker_id = "El trabajador es requerido";
        }

        if (!formData.scheduled_date) {
            newErrors.scheduled_date = "La fecha programada es requerida";
        }

        if (!formData.status) {
            newErrors.status = "El estado es requerido";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setIsSubmitting(true);

        try {
            // Convertir la fecha local a ISO string para enviar al backend
            const scheduledDate = new Date(formData.scheduled_date);

            const dataToSend = {
                ...formData,
                property_id: parseInt(formData.property_id),
                worker_id: parseInt(formData.worker_id),
                scheduled_date: scheduledDate.toISOString()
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
                            <Icons.Calendar className="h-5 w-5" />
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
                        {/* Propiedad */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Propiedad *
                            </label>
                            <select
                                name="property_id"
                                value={formData.property_id}
                                onChange={handleChange}
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.property_id ? "border-red-500" : "border-gray-300"
                                    }`}
                            >
                                <option value="">Seleccionar propiedad</option>
                                {properties.map(property => (
                                    <option key={property.id} value={property.id}>
                                        {property.address} - Lote {property.lot_number}, Manzana {property.block_number}
                                    </option>
                                ))}
                            </select>
                            {errors.property_id && (
                                <p className="mt-1 text-sm text-red-600">{errors.property_id}</p>
                            )}
                        </div>

                        {/* Trabajador */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Trabajador *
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
                                        {worker.first_name} {worker.last_name} - {worker.email}
                                    </option>
                                ))}
                            </select>
                            {errors.worker_id && (
                                <p className="mt-1 text-sm text-red-600">{errors.worker_id}</p>
                            )}
                        </div>

                        {/* Fecha Programada */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Fecha y Hora Programada *
                            </label>
                            <input
                                type="datetime-local"
                                name="scheduled_date"
                                value={formData.scheduled_date}
                                onChange={handleChange}
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.scheduled_date ? "border-red-500" : "border-gray-300"
                                    }`}
                            />
                            {errors.scheduled_date && (
                                <p className="mt-1 text-sm text-red-600">{errors.scheduled_date}</p>
                            )}
                        </div>

                        {/* Estado */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Estado *
                            </label>
                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white ${errors.status ? "border-red-500" : "border-gray-300"
                                    }`}
                            >
                                <option value="PLANNED">Programada</option>
                                <option value="IN_PROGRESS">En Progreso</option>
                                <option value="COMPLETED">Completada</option>
                            </select>
                            {errors.status && (
                                <p className="mt-1 text-sm text-red-600">{errors.status}</p>
                            )}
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
        </AnimatePresence>
    );
}
