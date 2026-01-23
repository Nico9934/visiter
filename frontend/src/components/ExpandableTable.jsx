"use client"

import React, { useState, useRef } from "react"
import Icons from "@/components/Icons"
import { motion, AnimatePresence, animate } from "framer-motion"

const tableRowVariants = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
}

export default function ExpandableTable({
    data,
    columns,
    expandedContent,
    onEdit,
    onDelete,
    customActions,
    onRowClick,
    getItemId = (item) => item.id,
    orderBy,
    orderDesc,
    onOrderChange,
    selectable,
    selectedItems = new Set(),
    onSelectionChange,
    isLoading = false,
    emptyMessage = "No hay datos disponibles",
    renderExpandedContent,
    renderCustomActions,
    rowClassName
}) {
    const [expandedRows, setExpandedRows] = useState(new Set())
    const rowRefs = useRef(new Map())
    const expandedContentRefs = useRef(new Map())

    const handleSelectItem = (id) => {
        if (!onSelectionChange) return
        const newSelection = new Set(selectedItems)
        if (newSelection.has(id)) newSelection.delete(id)
        else newSelection.add(id)
        onSelectionChange(newSelection)
    }

    const handleSelectAll = () => {
        if (!onSelectionChange) return
        if (selectedItems.size === data.length) {
            onSelectionChange(new Set())
        } else {
            const newSelection = new Set(data.map((item) => getItemId(item)))
            onSelectionChange(newSelection)
        }
    }

    const toggleRowExpansion = (id) => {
        const wasExpanded = expandedRows.has(id)

        if (wasExpanded) {
            const newExpanded = new Set(expandedRows)
            newExpanded.delete(id)
            setExpandedRows(newExpanded)
        } else {
            const newExpanded = new Set()
            newExpanded.add(id)
            setExpandedRows(newExpanded)

            setTimeout(() => {
                const rowElement = rowRefs.current.get(id)
                if (rowElement) {
                    const elementTop = rowElement.getBoundingClientRect().top
                    const windowHeight = window.innerHeight
                    const targetScroll = window.scrollY + elementTop - (windowHeight / 2)

                    animate(window.scrollY, targetScroll, {
                        duration: 0.5,
                        ease: [0.25, 0.1, 0.25, 1],
                        onUpdate: (value) => {
                            window.scrollTo(0, value)
                        }
                    })
                }
            }, 100)
        }
    }

    const getValue = (item, key) => {
        let value
        if (typeof key === "string" && key.includes(".")) {
            value = key.split(".").reduce((obj, k) => obj?.[k], item)
        } else {
            value = item[key]
        }
        if (value === null || value === undefined) return ""
        if (typeof value === "object") return JSON.stringify(value)
        // No convertir booleanos a string para que las funciones render puedan usarlos correctamente
        if (typeof value === "boolean") return value
        return String(value)
    }

    const showEmptyState = !isLoading && data.length === 0
    const hasData = data.length > 0

    // Si no hay datos y no está cargando, mostrar solo el estado vacío
    if (showEmptyState) {
        return (
            <div className="bg-card rounded-lg shadow-sm border border-border overflow-hidden">
                <div className="flex justify-center items-center h-64">
                    <p className="text-muted-foreground">{emptyMessage}</p>
                </div>
            </div>
        )
    }

    // Si está cargando y no hay datos (primera carga), mostrar solo spinner
    if (isLoading && !hasData) {
        return (
            <div className="bg-card rounded-lg shadow-sm border border-border overflow-hidden">
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                </div>
            </div>
        )
    }

    return (
        <div className="bg-card rounded-lg shadow-sm border border-border overflow-hidden relative">
            {/* Spinner overlay cuando está cargando con datos existentes */}
            {isLoading && hasData && (
                <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex justify-center items-center z-50">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                </div>
            )}

            {/* 🌐 Vista móvil */}
            <div className="md:hidden w-full">
                {data.map((item) => {
                    const itemId = getItemId(item)
                    const isExpanded = expandedRows.has(itemId)
                    const customRowClass = rowClassName ? rowClassName(item) : ""
                    return (
                        <div
                            key={itemId}
                            className={`border-b border-gray-200 dark:border-gray-700 p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition ${customRowClass}`}
                            onClick={() => {
                                toggleRowExpansion(itemId)
                                onRowClick?.(item)
                            }}
                        >
                            <div className="flex justify-between items-start mb-2">
                                <div className="flex-1 space-y-1">
                                    {columns.slice(0, 2).map((column) => {
                                        const value = getValue(item, column.key)
                                        const renderedValue = column.render ? column.render(value, item) : value
                                        return (
                                            <div key={String(column.key)} className="text-sm">
                                                <span className="font-medium text-gray-600 dark:text-gray-400">{column.label || column.header}: </span>
                                                {column.render ? (
                                                    <span>{renderedValue}</span>
                                                ) : (
                                                    <span className="text-gray-900 dark:text-gray-100">{renderedValue}</span>
                                                )}
                                            </div>
                                        )
                                    })}
                                </div>

                                <div className="flex flex-col items-end gap-2">
                                    {renderCustomActions && (
                                        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                                            {renderCustomActions(item)}
                                        </div>
                                    )}
                                    {onEdit && !renderCustomActions && (
                                        <div className="flex gap-2">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    onEdit(item)
                                                }}
                                                className="h-8 w-8 p-0 flex items-center justify-center hover:bg-gray-100 rounded"
                                            >
                                                <Icons.Edit className="h-4 w-4" />
                                            </button>
                                        </div>
                                    )}
                                    {selectable && (
                                        <div className="flex justify-end w-full pr-2">
                                            <input
                                                type="checkbox"
                                                checked={selectedItems.has(itemId)}
                                                onChange={() => handleSelectItem(itemId)}
                                                onClick={(e) => e.stopPropagation()}
                                                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>

                            {isExpanded && (renderExpandedContent || expandedContent) && (
                                <div className="mt-4 pt-4 border-t border-gray-100 animate-in slide-in-from-top-2 duration-200">
                                    {renderExpandedContent ? renderExpandedContent(item) : expandedContent(item)}
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>

            {/* 💻 Vista desktop */}
            <div className="hidden md:block overflow-x-auto relative w-full">
                <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-20 backdrop-blur-sm">
                        <tr>
                            {selectable && (
                                <th className="w-8 px-4 py-2 text-center">
                                    <input
                                        type="checkbox"
                                        checked={selectedItems.size === data.length}
                                        onChange={handleSelectAll}
                                        onClick={(e) => e.stopPropagation()}
                                        className="cursor-pointer"
                                    />
                                </th>
                            )}
                            <th className="w-8 px-4 py-2 text-center"></th>
                            {columns.map((column, index) => {
                                const isActive = orderBy === column.key
                                let icon = null
                                if (column.sortable) {
                                    icon = isActive
                                        ? orderDesc
                                            ? <Icons.ChevronDown className="w-4 h-4 text-gray-900" />
                                            : <Icons.ChevronUp className="w-4 h-4 text-gray-900" />
                                        : <Icons.ChevronUp className="w-4 h-4 text-gray-400" />
                                }
                                return (
                                    <th
                                        key={`header-${String(column.key) || index}`}
                                        className={`px-4 py-2 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider ${column.className || ""}`}
                                    >
                                        {column.sortable ? (
                                            <button
                                                type="button"
                                                className="flex items-center gap-1 cursor-pointer"
                                                onClick={() => onOrderChange?.(String(column.key))}
                                            >
                                                {column.label || column.header}
                                                {icon}
                                            </button>
                                        ) : (
                                            <div className="flex items-center gap-1">
                                                {column.label || column.header}
                                                {icon}
                                            </div>
                                        )}
                                    </th>
                                )
                            })}
                            <th className="w-20 px-4 py-2 text-center text-xs font-medium text-gray-600 uppercase tracking-wider">
                                Acciones
                            </th>
                        </tr>
                    </thead>

                    <tbody className="divide-y">
                        {data.map((item, index) => {
                            const itemId = getItemId(item)
                            const isExpanded = expandedRows.has(itemId)
                            const isEven = index % 2 === 0
                            const customRowClass = rowClassName ? rowClassName(item) : ""
                            return (
                                <React.Fragment key={itemId}>
                                    <motion.tr
                                        ref={(el) => {
                                            if (el) rowRefs.current.set(itemId, el)
                                            else rowRefs.current.delete(itemId)
                                        }}
                                        variants={tableRowVariants}
                                        initial="initial"
                                        animate="animate"
                                        transition={{ delay: index * 0.015 }}
                                        className={`hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-150 cursor-pointer ${isEven ? "bg-white dark:bg-gray-800" : "bg-gray-50/50 dark:bg-gray-800/50"} ${customRowClass}`}
                                        onClick={() => {
                                            toggleRowExpansion(itemId)
                                            onRowClick?.(item)
                                        }}
                                    >
                                        {selectable && (
                                            <td className="px-4 py-2 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedItems.has(itemId)}
                                                    onChange={() => handleSelectItem(itemId)}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="cursor-pointer"
                                                />
                                            </td>
                                        )}
                                        <td className="px-4 py-2"></td>

                                        {columns.map((column, index) => {
                                            const value = getValue(item, column.key)
                                            return (
                                                <td
                                                    key={`cell-${itemId}-${String(column.key) || index}`}
                                                    className={`px-4 py-2 text-sm text-gray-900 dark:text-gray-100 ${column.className || ""}`}
                                                >
                                                    {column.render ? column.render(value, item) : value}
                                                </td>
                                            )
                                        })}

                                        <td className="px-4 py-2 text-center" onClick={(e) => e.stopPropagation()}>
                                            <div className="flex items-center justify-center gap-1">
                                                {renderCustomActions ? (
                                                    renderCustomActions(item)
                                                ) : (
                                                    <>
                                                        {onEdit && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    onEdit(item)
                                                                }}
                                                                className="h-8 w-8 p-0 hover:bg-blue-50 hover:text-blue-600 flex items-center justify-center rounded"
                                                            >
                                                                <Icons.Edit className="h-4 w-4" />
                                                            </button>
                                                        )}
                                                        {customActions && customActions(item)}
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </motion.tr>

                                    <AnimatePresence mode="wait">
                                        {(renderExpandedContent || expandedContent) && isExpanded && (
                                            <motion.tr
                                                ref={(el) => {
                                                    if (el) expandedContentRefs.current.set(itemId, el)
                                                    else expandedContentRefs.current.delete(itemId)
                                                }}
                                                key={`expanded-${itemId}`}
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                exit={{ opacity: 0 }}
                                                transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
                                            >
                                                <td colSpan={columns.length + 3} className="px-4 py-0">
                                                    <motion.div
                                                        initial={{ height: 0, opacity: 0 }}
                                                        animate={{ height: "auto", opacity: 1 }}
                                                        exit={{ height: 0, opacity: 0 }}
                                                        transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
                                                    >
                                                        {renderExpandedContent ? renderExpandedContent(item) : expandedContent(item)}
                                                    </motion.div>
                                                </td>
                                            </motion.tr>
                                        )}
                                    </AnimatePresence>
                                </React.Fragment>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
