"use client";

import PageLayout from "@/components/PageLayout";
import TableComponents from "@/components/Table";
const { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } = TableComponents;
import { useTableState } from "@/hooks/useTableState";
import { useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function PermisosPage() {
    const [loading] = useState(false);

    const {
        filteredData,
        searchTerm,
        setSearchTerm,
        setIsCreateDialogOpen,
    } = useTableState({
        initialData: [],
        searchFields: [],
    });

    return (
        <ProtectedRoute allowedRoles={['ADMIN']}>
            <PageLayout
                title="Permisos"
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder="Buscar permiso..."
                onCreateClick={() => setIsCreateDialogOpen(true)}
                createButtonLabel="Nuevo Permiso"
                showSearch={false}
                showCreateButton={false}
            >
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Barrio</TableHead>
                                <TableHead>Rol</TableHead>
                                <TableHead>Módulo</TableHead>
                                <TableHead className="text-center">Leer</TableHead>
                                <TableHead className="text-center">Crear</TableHead>
                                <TableHead className="text-center">Actualizar</TableHead>
                                <TableHead className="text-center">Eliminar</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            <TableRow>
                                <TableCell colSpan={7} className="text-center text-gray-500">
                                    No hay permisos configurados
                                </TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </div>
            </PageLayout>
        </ProtectedRoute>
    );
}
