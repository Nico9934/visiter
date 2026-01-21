'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import useAuth from '@/hooks/useAuth';
import Input from '@/components/Input';
import Button from '@/components/Button';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const router = useRouter();

    // Modo desarrollo
    const isDevelopment = process.env.NODE_ENV === 'development';

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const success = await login(email, password);
            if (success) {
                // El AuthContext se encarga de redirigir
            }
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setLoading(false);
        }
    };

    // Quick login para desarrollo
    const quickLogin = async (userEmail, userPassword) => {
        setEmail(userEmail);
        setPassword(userPassword);
        setLoading(true);

        try {
            await login(userEmail, userPassword);
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4 transition-colors duration-300">
            <AnimatePresence mode="wait">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5 }}
                    className="w-full max-w-md"
                >
                    <div className="bg-card rounded-2xl shadow-xl p-8 border border-border">
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                            className="text-center mb-8"
                        >
                            <h1 className="text-4xl font-bold text-foreground mb-2">Visiter</h1>
                            <p className="text-gray-600 dark:text-gray-400">Gestión de Visitas</p>
                        </motion.div>

                        <motion.form
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.3 }}
                            onSubmit={handleSubmit}
                            className="space-y-6"
                        >
                            <Input
                                label="Email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="tu@email.com"
                                required
                            />

                            <Input
                                label="Contraseña"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                required
                            />

                            <Button
                                type="submit"
                                variant="primary"
                                size="lg"
                                disabled={loading}
                                className="w-full"
                            >
                                {loading ? (
                                    <span className="flex items-center justify-center">
                                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Iniciando sesión...
                                    </span>
                                ) : (
                                    'Iniciar Sesión'
                                )}
                            </Button>
                        </motion.form>

                        {/* Quick Login - Solo en Desarrollo */}
                        {isDevelopment && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.4 }}
                                className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg"
                            >
                                <p className="text-xs font-semibold text-yellow-800 mb-3 text-center">
                                    🚀 Quick Login - Modo Desarrollo
                                </p>
                                <div className="grid grid-cols-3 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => quickLogin('gerencia@canopia.com.ar', 'admin123')}
                                        disabled={loading}
                                        className="px-3 py-2 bg-purple-100 hover:bg-purple-200 text-purple-800 rounded text-xs font-medium transition-colors disabled:opacity-50"
                                    >
                                        👨‍💼 Admin
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => quickLogin('elias.mantenimiento@gmail.com', 'worker123')}
                                        disabled={loading}
                                        className="px-3 py-2 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded text-xs font-medium transition-colors disabled:opacity-50"
                                    >
                                        👷 Worker
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => quickLogin('m.gonzalez@stthomas.com.ar', 'client123')}
                                        disabled={loading}
                                        className="px-3 py-2 bg-green-100 hover:bg-green-200 text-green-800 rounded text-xs font-medium transition-colors disabled:opacity-50"
                                    >
                                        🏠 Cliente
                                    </button>
                                </div>
                                <p className="text-xs text-yellow-700 mt-2 text-center">
                                    Usa el seed del backend: <code className="bg-yellow-100 px-1 rounded">uv run seed.py</code>
                                </p>
                            </motion.div>
                        )}

                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.5 }}
                            className="mt-6 text-center"
                        >
                            <p className="text-sm text-gray-600">
                                ¿Olvidaste tu contraseña?{' '}
                                <a href="#" className="text-blue-600 hover:text-blue-700 font-medium">
                                    Recuperar
                                </a>
                            </p>
                        </motion.div>
                    </div>

                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.6 }}
                        className="text-center text-sm text-gray-600 mt-6"
                    >
                        © 2026 Visiter. Todos los derechos reservados.
                    </motion.p>
                </motion.div>
            </AnimatePresence>
        </div>
    );
}
