"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import useAuth from '@/hooks/useAuth';
import { motion, AnimatePresence } from 'framer-motion';
import Icons from './Icons';
import ThemeToggle from './ThemeToggle';

const navigation = [
    {
        label: 'Dashboard',
        href: '/dashboard/admin',
        icon: Icons.Home,
        roles: ['ADMIN', 'WORKER', 'CLIENT'],
    },
    {
        label: 'Barrios',
        href: '/dashboard/admin/neighborhoods',
        icon: Icons.MapPin,
        roles: ['ADMIN'],
    },
    {
        label: 'Usuarios',
        href: '/dashboard/admin/users',
        icon: Icons.Users,
        roles: ['ADMIN'],
    },
    {
        label: 'Propiedades',
        href: '/dashboard/admin/properties',
        icon: Icons.Building,
        roles: ['ADMIN', 'CLIENT'],
    },
    {
        label: 'Visitas',
        href: '/dashboard/admin/visits',
        icon: Icons.Calendar,
        roles: ['ADMIN', 'WORKER', 'CLIENT'],
    },
    {
        label: 'Tareas',
        href: '/dashboard/admin/tasks',
        icon: Icons.CheckSquare,
        roles: ['ADMIN', 'WORKER'],
    },
    {
        label: 'Permisos',
        href: '/dashboard/admin/permissions',
        icon: Icons.Shield,
        roles: ['ADMIN'],
    },
];

function Sidebar({ variant, workerMode = false }) {
    const [isOpen, setIsOpen] = useState(false);
    const [isPinned, setIsPinned] = useState(true);
    const pathname = usePathname();
    const { user, logout } = useAuth();
    const isMobile = variant === 'mobile';

    useEffect(() => {
        if (variant === "desktop") {
            const savedPinned = localStorage.getItem("sidebarPinned");
            if (savedPinned !== null) {
                setIsPinned(savedPinned === "true");
            }
        }
    }, [variant]);

    const togglePin = () => {
        if (variant !== "desktop") return;
        const newPinned = !isPinned;
        setIsPinned(newPinned);
        localStorage.setItem("sidebarPinned", newPinned.toString());
    };

    const handleLogout = async () => {
        await logout();
    };

    // Filtrar navegación según rol y modo
    let filteredNavigation = navigation.filter(item =>
        item.roles.includes(user?.role || 'CLIENT')
    );

    // Si es modo worker, mostrar solo Tareas y Visitas
    if (workerMode) {
        filteredNavigation = filteredNavigation.filter(item =>
            item.label === 'Tareas' || item.label === 'Visitas'
        );
    }

    const cn = (...classes) => classes.filter(Boolean).join(' ');

    return (
        <>
            {/* Botón de menú flotante para móvil */}
            {isMobile && (
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="fixed top-4 left-4 z-40 md:hidden shadow-md rounded-full bg-card p-2 text-foreground"
                >
                    {isOpen ? <Icons.X className="h-6 w-6" /> : <Icons.Menu className="h-6 w-6" />}
                </button>
            )}

            {/* Overlay mobile */}
            <AnimatePresence>
                {isMobile && isOpen && (
                    <motion.button
                        type="button"
                        aria-label="Cerrar menú"
                        className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm md:hidden"
                        onClick={() => setIsOpen(false)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                    />
                )}
            </AnimatePresence>

            {/* Sidebar */}
            <motion.aside
                className={cn(
                    "bg-card border-r border-border",
                    isMobile
                        ? "fixed top-0 bottom-0 left-0 z-40 min-h-screen overflow-hidden"
                        : cn(
                            "sticky top-0 h-screen transition-all duration-300 ease-in-out",
                            isPinned ? "w-64" : "w-16"
                        )
                )}
                initial={false}
                animate={
                    isMobile
                        ? { x: isOpen ? 0 : "-100%" }
                        : {}
                }
                transition={{
                    duration: 0.3,
                    ease: [0.4, 0, 0.2, 1]
                }}
                style={isMobile ? { width: '18rem' } : undefined}
            >
                <div className="flex h-full flex-col">
                    {/* Header con logo + pin */}
                    <div className="flex items-center border-b border-border px-2 p-4 flex-shrink-0 mt-3">
                        <div className={cn(
                            "flex w-full",
                            isPinned ? "flex-row items-center justify-between gap-2" : "flex-col items-center justify-center gap-2"
                        )}>
                            <div className="flex items-center gap-2">
                                <div className="w-10 h-10 rounded-lg flex items-center justify-center overflow-hidden">
                                    <img src="/visiterIcon.svg" alt="Visiter" className="w-full h-full" />
                                </div>
                                {isPinned && (
                                    <div className="flex flex-col">
                                        <h1 className="text-lg font-bold text-foreground whitespace-nowrap">
                                            Visiter
                                        </h1>
                                        <p className="text-xs text-muted-foreground whitespace-nowrap">
                                            Gestión de Visitas
                                        </p>
                                    </div>
                                )}
                            </div>

                            {!isMobile && (
                                <button
                                    className="h-8 w-8 hidden md:flex items-center justify-center hover:bg-muted rounded"
                                    onClick={togglePin}
                                >
                                    {isPinned ? (
                                        <Icons.PanelLeftClose className="h-4 w-4" />
                                    ) : (
                                        <Icons.PanelLeftOpen className="h-4 w-4" />
                                    )}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Navegación */}
                    <nav className="flex-1 overflow-y-auto p-4 min-h-0">
                        <div className="space-y-1">
                            {filteredNavigation.map((item) => {
                                const isActive = pathname === item.href;
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.label}
                                        href={item.href}
                                        className={cn(
                                            "flex items-center rounded-lg text-sm font-medium transition-colors",
                                            !isPinned && !isMobile ? "justify-center p-2.5" : "justify-start gap-3 px-3 py-2",
                                            isActive
                                                ? "bg-primary text-white"
                                                : "text-foreground hover:bg-muted"
                                        )}
                                        onClick={() => {
                                            if (isMobile) setIsOpen(false);
                                        }}
                                    >
                                        <Icon className="h-5 w-5 flex-shrink-0" />
                                        {(isPinned || isMobile) && <span>{item.label}</span>}
                                    </Link>
                                );
                            })}
                        </div>
                    </nav>

                    {/* Footer */}
                    <div className="border-t border-border p-4 space-y-3 flex-shrink-0 bg-card mt-auto">
                        {/* Theme Toggle */}
                        <div className={cn(
                            "flex items-center gap-3",
                            !isPinned && !isMobile && "justify-center p-2"
                        )}>
                            <ThemeToggle />
                            {(isPinned || isMobile) && (
                                <span className="text-sm text-muted-foreground">
                                    Tema
                                </span>
                            )}
                        </div>

                        {/* Usuario */}
                        <div className={cn(
                            "flex items-center gap-3 rounded-lg bg-muted",
                            !isPinned && !isMobile ? "justify-center p-2.5" : "px-3 py-2"
                        )}>
                            <Icons.User className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                            {(isPinned || isMobile) && (
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium text-foreground truncate">
                                        {user?.email || "Usuario"}
                                    </p>
                                    <div className="flex items-center gap-1 mt-0.5">
                                        <Icons.Shield className="h-3 w-3 text-gray-500" />
                                        <span className="text-xs text-muted-foreground">
                                            {user?.role || "Sin rol"}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Logout */}
                        <button
                            onClick={handleLogout}
                            className={cn(
                                "w-full flex items-center gap-3 text-sm font-medium text-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors",
                                !isPinned && !isMobile ? "justify-center p-2.5" : "px-3 py-2"
                            )}
                        >
                            <Icons.LogOut className="h-4 w-4 flex-shrink-0" />
                            {(isPinned || isMobile) && "Cerrar Sesión"}
                        </button>

                        {/* Versión */}
                        {(isPinned || isMobile) && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                                Versión 1.0.0
                            </p>
                        )}
                    </div>
                </div>
            </motion.aside>
        </>
    );
}

export default Sidebar;
