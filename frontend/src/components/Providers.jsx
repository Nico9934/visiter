'use client';

import { AuthProvider } from '@/context/AuthContext';
import { ToastContainer } from 'react-toastify';
import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext({ theme: 'light', toggleTheme: () => { } });

export const useTheme = () => useContext(ThemeContext);

function CustomThemeProvider({ children }) {
    const [theme, setTheme] = useState('light');
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        // Obtener tema del localStorage
        const savedTheme = localStorage.getItem('visiter-theme') || 'light';
        setTheme(savedTheme);
        document.documentElement.classList.toggle('dark', savedTheme === 'dark');
        setMounted(true);
    }, []);

    const toggleTheme = () => {
        const newTheme = theme === 'dark' ? 'light' : 'dark';
        console.log('🎨 Cambiando tema a:', newTheme);
        setTheme(newTheme);
        localStorage.setItem('visiter-theme', newTheme);
        document.documentElement.classList.toggle('dark', newTheme === 'dark');
        console.log('✅ Clase HTML:', document.documentElement.className);
    };

    if (!mounted) {
        return <>{children}</>;
    }

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export default function Providers({ children }) {
    return (
        <CustomThemeProvider>
            <AuthProvider>
                {children}
                <ToastContainer
                    position="top-right"
                    autoClose={3000}
                    hideProgressBar={false}
                    newestOnTop
                    closeOnClick
                    rtl={false}
                    pauseOnFocusLoss
                    draggable
                    pauseOnHover
                    theme="dark"
                />
            </AuthProvider>
        </CustomThemeProvider>
    );
}
