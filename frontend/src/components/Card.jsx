'use client';

import { motion } from 'framer-motion';

export default function Card({ children, className = '', ...props }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className={`bg-card text-card-foreground rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 border border-border ${className}`}
            {...props}
        >
            {children}
        </motion.div>
    );
}
