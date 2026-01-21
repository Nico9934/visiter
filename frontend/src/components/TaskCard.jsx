'use client';

import { motion } from 'framer-motion';
import Card from './Card';

export default function TaskCard({ task, onClick, index = 0 }) {
    const statusColors = {
        pending: 'bg-yellow-100 text-yellow-800',
        in_progress: 'bg-blue-100 text-blue-800',
        completed: 'bg-green-100 text-green-800',
    };

    const priorityColors = {
        low: 'text-green-600',
        medium: 'text-yellow-600',
        high: 'text-red-600',
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            whileHover={{ y: -4 }}
            onClick={onClick}
            className="cursor-pointer"
        >
            <Card className="p-4">
                <div className="flex justify-between items-start mb-3">
                    <h3 className="text-lg font-semibold text-gray-900">{task.title}</h3>
                    <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${statusColors[task.status] || statusColors.pending
                            }`}
                    >
                        {task.status === 'pending' && 'Pendiente'}
                        {task.status === 'in_progress' && 'En Progreso'}
                        {task.status === 'completed' && 'Completada'}
                    </span>
                </div>

                {task.description && (
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                        {task.description}
                    </p>
                )}

                <div className="flex justify-between items-center">
                    {task.priority && (
                        <span className={`text-sm font-medium ${priorityColors[task.priority]}`}>
                            Prioridad: {task.priority === 'low' && 'Baja'}
                            {task.priority === 'medium' && 'Media'}
                            {task.priority === 'high' && 'Alta'}
                        </span>
                    )}

                    {task.due_date && (
                        <span className="text-sm text-gray-500">
                            {new Date(task.due_date).toLocaleDateString('es-ES')}
                        </span>
                    )}
                </div>

                {task.assigned_to && (
                    <div className="mt-3 pt-3 border-t border-gray-100">
                        <p className="text-xs text-gray-500">
                            Asignado a: <span className="font-medium">{task.assigned_to.name}</span>
                        </p>
                    </div>
                )}
            </Card>
        </motion.div>
    );
}
