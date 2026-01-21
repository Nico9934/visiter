'use client';

import { createContext, useState, useEffect, useContext } from 'react';
import { useRouter } from 'next/navigation';
import authService from '@/services/authService';
import { toast } from 'react-toastify';
import ChangePasswordModal from '@/components/ChangePasswordModal';
import logger from '@/utils/logger';

const AuthContext = createContext({});

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [mustChangePassword, setMustChangePassword] = useState(false);
    const router = useRouter();

    logger.debug('🔐 AuthProvider render - user:', user, 'loading:', loading);

    // Cargar usuario al iniciar
    useEffect(() => {
        logger.debug('🔄 AuthProvider useEffect - llamando loadUser()');
        loadUser();
    }, []);

    const loadUser = async () => {
        logger.debug('📡 loadUser() iniciando...');
        try {
            const isAuth = authService.isAuthenticated();
            logger.debug('🔑 isAuthenticated:', isAuth);

            if (isAuth) {
                const userData = authService.getUser();
                logger.debug('👤 userData de localStorage:', userData);

                if (userData) {
                    logger.debug('✅ Usando userData de localStorage');
                    setUser(userData);
                } else {
                    logger.debug('📡 Obteniendo usuario del backend...');
                    try {
                        // Si no hay usuario en localStorage, obtenerlo del backend
                        const currentUser = await authService.getCurrentUser();
                        logger.debug('✅ Usuario del backend:', currentUser);
                        setUser(currentUser);
                    } catch (error) {
                        // Si falla (401), el interceptor ya limpió el storage
                        logger.debug('❌ Error al obtener usuario del backend (probablemente 401)');
                        setUser(null);
                    }
                }
            } else {
                logger.debug('❌ No autenticado - no hay token');
                setUser(null);
            }
        } catch (error) {
            logger.error('❌ Error al cargar usuario:', error);
            authService.logout();
            setUser(null);
        } finally {
            logger.debug('🏁 loadUser() finalizado - setLoading(false)');
            setLoading(false);
        }
    };

    const login = async (email, password) => {
        try {
            const data = await authService.login(email, password);
            if (data) {
                const currentUser = await authService.getCurrentUser();
                setUser(currentUser);

                // Verificar si debe cambiar contraseña
                if (currentUser.must_change_password) {
                    setMustChangePassword(true);
                    toast.warning('Debes cambiar tu contraseña');
                } else {
                    toast.success('¡Bienvenido!');
                    // Redirigir según el rol
                    redirectByRole(currentUser.role);
                }
                return true;
            }
            return false;
        } catch (error) {
            logger.error('Error en login:', error);
            const errorMessage = error.response?.data?.detail || 'Error al iniciar sesión';
            toast.error(errorMessage);
            return false;
        }
    };

    const logout = () => {
        authService.logout();
        setUser(null);
        toast.info('Sesión cerrada');
        router.push('/login');
    };

    const redirectByRole = (role) => {
        // Todos los usuarios van al mismo dashboard
        // Las vistas se personalizan según el rol dentro del dashboard
        router.push('/dashboard/admin');
    };

    const hasRole = (roles) => {
        if (!user) return false;
        if (Array.isArray(roles)) {
            return roles.includes(user.role);
        }
        return user.role === roles;
    };

    const handlePasswordChanged = async () => {
        // Recargar usuario para actualizar must_change_password
        try {
            const currentUser = await authService.getCurrentUser();
            setUser(currentUser);
            setMustChangePassword(false);
            toast.success('¡Contraseña actualizada! Redirigiendo...');

            // Redirigir según el rol
            setTimeout(() => {
                redirectByRole(currentUser.role);
            }, 1000);
        } catch (error) {
            logger.error('Error al recargar usuario:', error);
        }
    };

    const value = {
        user,
        loading,
        login,
        logout,
        hasRole,
        isAuthenticated: !!user,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
            {mustChangePassword && <ChangePasswordModal onPasswordChanged={handlePasswordChanged} />}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth debe usarse dentro de AuthProvider');
    }
    return context;
}

export default AuthContext;
