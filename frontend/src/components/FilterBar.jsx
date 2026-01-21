"use client";

import Icons from "./Icons";

/**
 * Componente de barra de filtros reutilizable
 * Combina selects y otros controles de filtrado con un estilo consistente tipo input
 */
export default function FilterBar({ filters, className = "" }) {
    if (!filters || filters.length === 0) return null;

    const renderFilter = (filter, index) => {
        switch (filter.type) {
            case "select":
                return (
                    <div key={index} className="flex flex-col gap-1 w-full sm:w-auto min-w-[200px]">
                        {filter.label && (
                            <label className="text-xs font-medium text-gray-600 dark:text-gray-400 px-1">
                                {filter.label}
                            </label>
                        )}
                        <select
                            value={filter.value}
                            onChange={(e) => filter.onChange(e.target.value)}
                            disabled={filter.disabled}
                            className="px-3 py-2 border border-border rounded-lg bg-card text-card-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed hover:border-muted-foreground/50 transition-colors w-full"
                        >
                            {filter.options.map((option, optIndex) => (
                                <option key={optIndex} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>
                );

            case "multi-select":
                // Para futuras implementaciones con multi-select
                return null;

            case "button-group":
                return (
                    <div key={index} className="flex flex-col gap-1 w-full sm:w-auto">
                        {filter.label && (
                            <label className="text-xs font-medium text-gray-600 dark:text-gray-400 px-1">
                                {filter.label}
                            </label>
                        )}
                        <div className="inline-flex items-center bg-card border border-border rounded-lg p-1">
                            {filter.options.map((option, optIndex) => (
                                <button
                                    key={optIndex}
                                    onClick={() => filter.onChange(option.value)}
                                    disabled={filter.disabled || option.disabled}
                                    className={`px-3 py-1.5 rounded-md transition-all text-sm font-medium ${filter.value === option.value
                                        ? `${option.activeColor || "bg-primary"} text-white shadow-sm`
                                        : "text-foreground hover:bg-muted"
                                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    </div>
                );

            case "checkbox":
                return (
                    <div key={index} className="flex items-center gap-2 px-3 py-2 border border-border rounded-lg 
                                                bg-card hover:border-muted-foreground/50 transition-colors">
                        <input
                            type="checkbox"
                            id={`filter-checkbox-${index}`}
                            checked={filter.value}
                            onChange={(e) => filter.onChange(e.target.checked)}
                            disabled={filter.disabled}
                            className="w-4 h-4 text-primary border-border rounded focus:ring-primary 
                                     disabled:opacity-50 disabled:cursor-not-allowed"
                        />
                        <label
                            htmlFor={`filter-checkbox-${index}`}
                            className="text-sm font-medium text-foreground cursor-pointer"
                        >
                            {filter.label}
                        </label>
                    </div>
                );

            case "date-range":
                return (
                    <div key={index} className="flex flex-col gap-1">
                        {filter.label && (
                            <label className="text-xs font-medium text-gray-600 dark:text-gray-400 px-1">
                                {filter.label}
                            </label>
                        )}
                        <div className="flex items-center gap-2">
                            <input
                                type="date"
                                value={filter.valueFrom}
                                onChange={(e) => filter.onChangeFrom(e.target.value)}
                                disabled={filter.disabled}
                                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg 
                                         bg-white dark:bg-gray-800 text-gray-900 dark:text-white
                                         focus:outline-none focus:ring-2 focus:ring-blue-500
                                         disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                            <span className="text-muted-foreground">-</span>
                            <input
                                type="date"
                                value={filter.valueTo}
                                onChange={(e) => filter.onChangeTo(e.target.value)}
                                disabled={filter.disabled}
                                className="px-3 py-2 border border-border rounded-lg 
                                         bg-card text-card-foreground
                                         focus:outline-none focus:ring-2 focus:ring-primary
                                         disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                        </div>
                    </div>
                );

            default:
                return null;
        }
    };

    return (
        <div className={`flex flex-wrap items-end justify-start gap-3 ${className}`}>
            {filters.map((filter, index) => renderFilter(filter, index))}

            {/* Botón de limpiar filtros */}
            {filters.some(f => f.showClearButton) && (
                <button
                    onClick={() => {
                        filters.forEach(filter => {
                            if (filter.onClear) {
                                filter.onClear();
                            }
                        });
                    }}
                    className="px-3 py-2 text-sm font-medium text-muted-foreground 
                             hover:text-foreground transition-colors
                             flex items-center gap-1"
                >
                    <Icons.X className="h-4 w-4" />
                    Limpiar filtros
                </button>
            )}
        </div>
    );
}
