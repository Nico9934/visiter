"use client";

import { useState } from "react";
import Icons from "./Icons";
import { motion, AnimatePresence } from "framer-motion";

export default function ImagePreviewModal({ imageUrl, title, onClose }) {
    const [isZoomed, setIsZoomed] = useState(false);

    if (!imageUrl) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                {/* Backdrop */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-black/90 backdrop-blur-md"
                />

                {/* Modal */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="relative bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white truncate flex items-center gap-2">
                            <Icons.Image className="h-5 w-5" />
                            {title || "Vista Previa"}
                        </h2>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setIsZoomed(!isZoomed)}
                                className="p-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                                title={isZoomed ? "Reducir zoom" : "Ampliar zoom"}
                            >
                                {isZoomed ? (
                                    <Icons.ZoomOut className="h-5 w-5" />
                                ) : (
                                    <Icons.ZoomIn className="h-5 w-5" />
                                )}
                            </button>
                            <button
                                onClick={onClose}
                                className="p-2 text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            >
                                <Icons.X className="h-5 w-5" />
                            </button>
                        </div>
                    </div>

                    {/* Image Container */}
                    <div className="flex-1 overflow-auto p-6 bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
                        <motion.img
                            src={imageUrl}
                            alt={title || "Imagen"}
                            animate={{
                                scale: isZoomed ? 1.5 : 1
                            }}
                            transition={{ duration: 0.3 }}
                            className="max-w-full max-h-full object-contain rounded-lg shadow-lg cursor-pointer"
                            onClick={() => setIsZoomed(!isZoomed)}
                            onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.parentElement.innerHTML = '<div class="text-center text-gray-500"><p class="text-lg">Error al cargar imagen</p><p class="text-sm mt-2">No se pudo cargar la imagen desde la URL proporcionada</p></div>';
                            }}
                        />
                    </div>

                    {/* Footer */}
                    <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                        <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
                            <span className="truncate max-w-md" title={imageUrl}>
                                {imageUrl}
                            </span>
                            <a
                                href={imageUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="ml-4 flex items-center gap-1 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                            >
                                <Icons.ExternalLink className="h-4 w-4" />
                                Abrir original
                            </a>
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
