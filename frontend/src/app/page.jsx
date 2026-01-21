'use client';

import { useEffect, useRef } from 'react';
import useAuth from '@/hooks/useAuth';
import { motion } from 'framer-motion';
import LoadingSpinner from '@/components/LoadingSpinner';

export default function Home() {
  const { user, loading } = useAuth();
  const redirected = useRef(false);

  useEffect(() => {
    // Evitar redirecciones múltiples
    if (redirected.current) return;
    if (loading) return;

    redirected.current = true;

    const redirectTo = (path) => {
      console.log('🚀 Redirigiendo a:', path);
      window.location.replace(path);
    };

    if (user) {
      switch (user.role) {
        case 'ADMIN':
          redirectTo('/dashboard/admin');
          break;
        case 'WORKER':
          redirectTo('/dashboard/worker');
          break;
        case 'CLIENT':
          redirectTo('/dashboard/client');
          break;
        default:
          redirectTo('/login');
      }
    } else {
      redirectTo('/login');
    }
  }, [user, loading]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center"
      >
        <h1 className="text-5xl font-bold text-gray-900 mb-4">Visiter</h1>
        <p className="text-gray-600 mb-8">Cargando aplicación...</p>
        <LoadingSpinner size="lg" />
      </motion.div>
    </div>
  );
}
