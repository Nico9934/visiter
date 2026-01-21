"use client"

import { useState, useEffect } from "react"

export function useTableState({
    initialData = [],
    searchFields = [],
}) {
    const [data, setData] = useState(initialData)
    const [originalData, setOriginalData] = useState(initialData)
    const [searchTerm, setSearchTerm] = useState("")
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
    const [editingItem, setEditingItem] = useState(null)

    // Sincronizar con cambios externos
    useEffect(() => {
        setData(initialData);
        setOriginalData(initialData);
    }, [initialData])

    // Filtrar datos por búsqueda
    const filteredData = data.filter((item) => {
        if (searchTerm === "") return true;

        return searchFields.some((field) => {
            const value = item[field]
            return (
                value &&
                String(value).toLowerCase().includes(searchTerm.toLowerCase())
            )
        })
    })

    return {
        filteredData,
        searchTerm,
        setSearchTerm,
        isCreateDialogOpen,
        setIsCreateDialogOpen,
        isEditDialogOpen,
        setIsEditDialogOpen,
        editingItem,
        setEditingItem,
        setInitialData: setOriginalData,
        handleCreate: (item) => setData((prev) => [...prev, item]),
        handleEdit: (item) => {
            setEditingItem(item);
            setIsEditDialogOpen(true);
        },
        handleUpdate: (updatedItem) => {
            setData((prev) =>
                prev.map((p) => (p.id === updatedItem.id ? updatedItem : p))
            )
            setEditingItem(null)
            setIsEditDialogOpen(false)
        },
        handleDelete: (id) => {
            setData((prev) => prev.filter((p) => p.id !== id))
        },
    }
}
