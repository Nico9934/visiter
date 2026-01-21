import { useState, useEffect } from 'react';
import tasksService from '@/services/tasksService';
import { toast } from 'react-toastify';

export function useTasks() {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchTasks = async () => {
        try {
            setLoading(true);
            const data = await tasksService.getAllTasks();
            setTasks(data);
            setError(null);
        } catch (err) {
            setError(err.message);
            toast.error('Error al cargar las tareas');
        } finally {
            setLoading(false);
        }
    };

    const fetchDailyTasks = async () => {
        try {
            setLoading(true);
            const data = await tasksService.getDailyTasks();
            setTasks(data);
            setError(null);
        } catch (err) {
            setError(err.message);
            toast.error('Error al cargar las tareas del día');
        } finally {
            setLoading(false);
        }
    };

    const createTask = async (taskData) => {
        try {
            const newTask = await tasksService.createTask(taskData);
            setTasks([...tasks, newTask]);
            toast.success('Tarea creada exitosamente');
            return newTask;
        } catch (err) {
            toast.error('Error al crear la tarea');
            throw err;
        }
    };

    const updateTask = async (id, taskData) => {
        try {
            const updatedTask = await tasksService.updateTask(id, taskData);
            setTasks(tasks.map((task) => (task.id === id ? updatedTask : task)));
            toast.success('Tarea actualizada');
            return updatedTask;
        } catch (err) {
            toast.error('Error al actualizar la tarea');
            throw err;
        }
    };

    const uploadPhoto = async (id, formData) => {
        try {
            const result = await tasksService.uploadTaskPhoto(id, formData);
            toast.success('Foto subida exitosamente');
            await fetchTasks(); // Recargar tareas
            return result;
        } catch (err) {
            toast.error('Error al subir la foto');
            throw err;
        }
    };

    const completeTask = async (id) => {
        try {
            const completedTask = await tasksService.completeTask(id);
            setTasks(tasks.map((task) => (task.id === id ? completedTask : task)));
            toast.success('Tarea completada');
            return completedTask;
        } catch (err) {
            toast.error('Error al completar la tarea');
            throw err;
        }
    };

    // NO cargamos automáticamente - el componente debe llamar fetchTasks() cuando lo necesite

    return {
        tasks,
        loading,
        error,
        fetchTasks,
        fetchDailyTasks,
        createTask,
        updateTask,
        uploadPhoto,
        completeTask,
    };
}
