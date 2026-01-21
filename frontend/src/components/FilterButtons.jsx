"use client";

/**
 * Componente de filtros reutilizable
 * Muestra botones de filtro con estado activo/inactivo
 */
export default function FilterButtons({ filters, className = "" }) {
    if (!filters || filters.length === 0) return null;

    return (
        <div className={`flex flex-wrap gap-2 ${className}`}>
            {filters.map((filter, index) => (
                <button
                    key={index}
                    onClick={filter.onClick}
                    className={`px-4 py-2 rounded-lg transition-colors font-medium ${filter.active
                            ? `${filter.activeColor || "bg-blue-600"} text-white shadow-sm`
                            : `bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 
                               hover:bg-gray-300 dark:hover:bg-gray-600`
                        }`}
                    disabled={filter.disabled}
                >
                    {filter.label}
                </button>
            ))}
        </div>
    );
}
