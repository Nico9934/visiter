"use client"

import { useState } from "react"
import Icons from "./Icons"
import { motion, AnimatePresence } from "framer-motion"

function PageLayout({
    title,
    searchTerm,
    onSearchChange,
    searchPlaceholder = "Buscar...",
    searchLabel = "Buscar",
    onCreateClick,
    createButtonLabel,
    children,
    showSearch = true,
    showCreateButton = true,
    extraFilters,
}) {
    const [isFiltersOpen, setIsFiltersOpen] = useState(false)

    const handleClearFilters = () => {
        onSearchChange?.("")
    }

    const renderFiltersAndButtons = () => (
        <div className="mt-4 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            {/* Filtros */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4 flex-1">
                {/* Búsqueda */}
                {showSearch && (
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            {searchLabel}
                        </label>
                        <div className="relative">
                            <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <input
                                type="text"
                                placeholder={searchPlaceholder}
                                value={searchTerm}
                                onChange={(e) => onSearchChange?.(e.target.value)}
                                className="pl-10 w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white"
                            />
                        </div>
                    </div>
                )}

                {/* Filtros extra */}
                {extraFilters}
            </div>

            {/* Botones */}
            <div className="flex justify-end gap-2">
                {(showSearch || extraFilters) && (
                    <button
                        onClick={handleClearFilters}
                        className="px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                        Limpiar filtros
                    </button>
                )}
                {showCreateButton && (
                    <button
                        onClick={onCreateClick}
                        className="sm:flex hidden items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                    >
                        <Icons.Plus className="h-4 w-4" />
                        {createButtonLabel}
                    </button>
                )}
            </div>
        </div>
    )

    return (
        <div className="flex flex-col h-full min-h-0">
            {/* HEADER STICKY */}
            <div className="sticky top-0 z-30 bg-card border-b border-border shadow-sm">
                <div className="p-4 sm:p-6">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-2">
                        <h1 className="text-xl sm:text-2xl font-bold text-foreground ml-14 sm:ml-0 text-right sm:text-left">
                            {title}
                        </h1>

                        {/* Mobile buttons */}
                        <div className="flex gap-2 items-center justify-end sm:hidden">
                            {(showSearch || extraFilters) && (
                                <button
                                    onClick={() => setIsFiltersOpen((prev) => !prev)}
                                    className="px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md"
                                >
                                    <Icons.Filter className="h-4 w-4" />
                                    {isFiltersOpen ? "Ocultar" : "Filtros"}
                                </button>
                            )}
                            {showCreateButton && (
                                <button
                                    onClick={onCreateClick}
                                    className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-md"
                                >
                                    <Icons.Plus className="h-4 w-4" />
                                    {createButtonLabel}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Desktop filters */}
                    <div className="hidden sm:block">
                        {renderFiltersAndButtons()}
                    </div>

                    {/* Mobile filters */}
                    <div className="sm:hidden">
                        <AnimatePresence>
                            {isFiltersOpen && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: "auto", opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                >
                                    {renderFiltersAndButtons()}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>

            {/* CONTENIDO CON SCROLL */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-background">
                {children}
            </div>
        </div>
    )
}

export default PageLayout;
