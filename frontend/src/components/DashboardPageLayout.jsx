"use client";

import Icons from "./Icons";

/**
 * Layout estándar para todas las páginas del dashboard
 * Proporciona estructura consistente con:
 * - Título de página
 * - Barra de búsqueda integrada con filtros
 * - Botón de acción principal
 * - Contenido principal (children)
 */
export default function DashboardPageLayout({
    // Título de la página
    title,

    // Búsqueda
    searchValue = "",
    onSearchChange,
    searchPlaceholder = "Buscar...",
    searchLabel = "Buscar",

    // Botón de acción principal (Nuevo X)
    actionLabel,
    onActionClick,
    actionIcon = <Icons.Plus className="h-5 w-5" />,

    // Filtros (componente personalizado)
    filters,

    // Contenido principal
    children,

    // Mensaje de error opcional
    error,
    errorIcon = <Icons.X className="h-12 w-12 text-red-500" />,
}) {
    return (
        <div className="min-h-screen space-y-4 sm:space-y-6 p-3 sm:p-6 bg-background pt-16 md:pt-6">
            {/* Header con título y botón de acción */}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-start sm:items-center justify-between">
                <h1 className="text-xl sm:text-2xl font-bold text-foreground">{title}</h1>

                {/* Botón de acción principal */}
                {onActionClick && (
                    <button
                        onClick={onActionClick}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 bg-primary text-primary-foreground rounded-lg 
                                 hover:bg-primary/90 active:bg-primary/80 transition-colors whitespace-nowrap
                                 shadow-sm hover:shadow-md font-medium text-sm sm:text-base"
                    >
                        {actionIcon}
                        {actionLabel}
                    </button>
                )}
            </div>

            {/* Búsqueda y filtros unificados */}
            {(onSearchChange || filters) && (
                <div className="w-full overflow-x-auto">
                    <div className="w-full">
                        <div className="flex flex-wrap items-end justify-start gap-3">
                            {/* Campo de búsqueda como filtro */}
                            {onSearchChange && (
                                <div className="flex flex-col gap-1 w-full sm:w-auto">
                                    <label className="text-xs font-medium text-gray-600 dark:text-gray-400 px-1">
                                        {searchLabel}
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={searchValue}
                                            onChange={(e) => onSearchChange(e.target.value)}
                                            placeholder={searchPlaceholder}
                                            className="w-full sm:w-80 px-3 py-2 pl-10 border border-border rounded-lg 
                                                     focus:outline-none focus:ring-2 focus:ring-primary 
                                                     bg-card text-card-foreground
                                                     placeholder-muted-foreground
                                                     hover:border-muted-foreground/50 transition-colors"
                                        />
                                        <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    </div>
                                </div>
                            )}

                            {/* Otros filtros */}
                            {filters}
                        </div>
                    </div>
                </div>
            )}

            {/* Mensaje de error */}
            {error && (
                <div className="py-12 text-center">
                    {errorIcon && <div className="mx-auto mb-4">{errorIcon}</div>}
                    <h3 className="text-lg font-semibold mb-2 text-foreground">
                        {error}
                    </h3>
                    <p className="text-muted-foreground">
                        Intente nuevamente más tarde.
                    </p>
                </div>
            )}

            {/* Contenido principal */}
            {!error && children}
        </div>
    );
}
