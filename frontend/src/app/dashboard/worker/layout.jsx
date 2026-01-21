"use client";

import Sidebar from "@/components/sidebar";

export default function WorkerLayout({ children }) {
    return (
        <div className="flex h-screen overflow-hidden">
            {/* Sidebar para desktop */}
            <Sidebar variant="desktop" workerMode={true} />

            {/* Contenido principal */}
            <div className="flex-1 flex flex-col overflow-hidden">
                {/* Sidebar móvil */}
                <Sidebar variant="mobile" workerMode={true} />

                {/* Área de contenido */}
                <main className="flex-1 overflow-y-auto bg-background">
                    {children}
                </main>
            </div>
        </div>
    );
}
