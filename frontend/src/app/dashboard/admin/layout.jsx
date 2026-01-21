"use client";

import Sidebar from "@/components/sidebar";
import ProtectedRoute from "@/components/ProtectedRoute";

export default function AdminLayout({ children }) {
    return (
        <ProtectedRoute allowedRoles={['ADMIN', 'WORKER', 'CLIENT']}>
            <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-[#0f1419]">
                {/* Sidebar Desktop */}
                <div className="hidden md:block">
                    <Sidebar variant="desktop" />
                </div>

                {/* Sidebar Mobile */}
                <div className="md:hidden">
                    <Sidebar variant="mobile" />
                </div>

                {/* Main Content */}
                <main className="flex-1 overflow-y-auto overflow-x-hidden bg-gray-50 dark:bg-[#0f1419]">
                    {children}
                </main>
            </div>
        </ProtectedRoute>
    );
}
