"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Icons from "./Icons";
import { toast } from "react-toastify";

export default function WorkerTaskCard({ task, onToggleComplete, onUploadPhotos, disabled = false }) {
    const [uploading, setUploading] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [showPreview, setShowPreview] = useState(false);

    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 0) {
            setSelectedFiles(files);
            setShowPreview(true);
        }
    };

    const handleUpload = async () => {
        if (selectedFiles.length === 0) return;

        setUploading(true);
        try {
            await onUploadPhotos(task.id, selectedFiles);
            toast.success(`${selectedFiles.length} foto(s) subida(s) con éxito`);
            setSelectedFiles([]);
            setShowPreview(false);
        } catch (error) {
            toast.error("Error al subir las fotos");
        } finally {
            setUploading(false);
        }
    };

    const removeFile = (index) => {
        setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`bg-card border border-border rounded-lg p-4 ${task.status === "COMPLETED" ? "opacity-60" : ""
                }`}
        >
            <div className="flex items-start gap-4">
                {/* Checkbox grande */}
                <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => onToggleComplete(task.id)}
                    disabled={disabled}
                    className={`flex-shrink-0 w-8 h-8 rounded-lg border-2 flex items-center justify-center transition-colors ${task.status === "COMPLETED"
                            ? "bg-green-500 border-green-500"
                            : "border-border hover:border-primary"
                        } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                >
                    {task.status === "COMPLETED" && (
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        >
                            <Icons.Check className="w-5 h-5 text-white" />
                        </motion.div>
                    )}
                </motion.button>

                {/* Contenido de la tarea */}
                <div className="flex-1 min-w-0">
                    <motion.h3
                        animate={{
                            textDecoration: task.status === "COMPLETED" ? "line-through" : "none",
                        }}
                        transition={{ duration: 0.3 }}
                        className="text-base font-medium text-foreground mb-1"
                    >
                        {task.task_type}
                    </motion.h3>
                    <p className="text-sm text-muted-foreground mb-2">{task.description}</p>

                    {task.cost && (
                        <div className="flex items-center gap-2 text-sm">
                            <span className="text-muted-foreground">Costo:</span>
                            <span className="font-medium text-foreground">${task.cost}</span>
                        </div>
                    )}

                    {/* Vista previa de fotos seleccionadas */}
                    <AnimatePresence>
                        {showPreview && selectedFiles.length > 0 && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                className="mt-3 space-y-2"
                            >
                                <div className="flex items-center justify-between">
                                    <p className="text-sm text-muted-foreground">
                                        {selectedFiles.length} archivo(s) seleccionado(s)
                                    </p>
                                    <button
                                        onClick={() => {
                                            setSelectedFiles([]);
                                            setShowPreview(false);
                                        }}
                                        className="text-xs text-muted-foreground hover:text-foreground"
                                    >
                                        Cancelar
                                    </button>
                                </div>
                                <div className="grid grid-cols-4 gap-2">
                                    {selectedFiles.map((file, index) => (
                                        <div key={index} className="relative group">
                                            <img
                                                src={URL.createObjectURL(file)}
                                                alt={`Preview ${index + 1}`}
                                                className="w-full h-16 object-cover rounded border border-border"
                                            />
                                            <button
                                                onClick={() => removeFile(index)}
                                                className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <Icons.X className="w-3 h-3" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                <button
                                    onClick={handleUpload}
                                    disabled={uploading}
                                    className="w-full py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                                >
                                    {uploading ? "Subiendo..." : "Subir fotos"}
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Botón de cámara */}
                <label
                    className={`flex-shrink-0 ${disabled || task.status === "COMPLETED"
                            ? "opacity-50 cursor-not-allowed"
                            : "cursor-pointer"
                        }`}
                >
                    <motion.div
                        whileHover={!disabled && task.status !== "COMPLETED" ? { scale: 1.05 } : {}}
                        whileTap={!disabled && task.status !== "COMPLETED" ? { scale: 0.95 } : {}}
                        className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center hover:bg-primary/20 transition-colors"
                    >
                        <Icons.Image className="w-6 h-6 text-primary" />
                    </motion.div>
                    <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleFileSelect}
                        disabled={disabled || task.status === "COMPLETED"}
                        className="hidden"
                    />
                </label>
            </div>

            {/* Indicador de fotos existentes */}
            {task.photo_count > 0 && (
                <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                    <Icons.Image className="w-4 h-4" />
                    <span>{task.photo_count} foto(s) subida(s)</span>
                </div>
            )}
        </motion.div>
    );
}
