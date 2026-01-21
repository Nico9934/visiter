'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import useAuth from '@/hooks/useAuth';
import { toast } from 'react-toastify';

export default function ProtectedRoute({ children, allowedRoles = [] }) {
    const { user, loading, isAuthenticated } = useAuth();
    const router = useRouter();

    console.log('🔒 ProtectedRoute - Estado:', {
        user,
        loading,
        isAuthenticated,
        allowedRoles,
        userRole: user?.role,
        hasAccess: allowedRoles.length === 0 || allowedRoles.includes(user?.role)
    });

    useEffect(() => {
        console.log('🔄 ProtectedRoute useEffect - loading:', loading);

        if (!loading) {
            console.log('✅ ProtectedRoute loading terminado');

            if (!isAuthenticated) {
                console.log('❌ No autenticado, redirigiendo a /login');
                router.push('/login');
            } else if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
                console.log('⛔ Usuario sin permisos, rol:', user?.role, 'roles permitidos:', allowedRoles);

                // Mostrar mensaje de error antes de redirigir
                toast.error('No tienes permisos para acceder a esta sección', {
                    position: 'top-center',
                    autoClose: 4000,
                });

                // Redirigir al dashboard principal (se personaliza según rol)
                console.log('➡️ Redirigiendo a /dashboard/admin');
                router.push('/dashboard/admin');
            } else {
                console.log('✅ Usuario autenticado y con permisos correctos');
            }
        } else {
            console.log('⏳ ProtectedRoute todavía cargando...');
        }
    }, [user, loading, isAuthenticated, allowedRoles, router]);

    if (loading) {
        console.log('⏳ Mostrando spinner de carga...');
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (!isAuthenticated) {
        console.log('❌ No autenticado, retornando null');
        return null;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
        console.log('⛔ Sin permisos, retornando null');
        return null;
    }

    console.log('✅ Renderizando children de ProtectedRoute');
    return <>{children}</>;
}
