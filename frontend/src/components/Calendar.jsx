"use client";

import { useState, useMemo } from "react";
import Icons from "./Icons";

/**
 * Componente de calendario simple para mostrar eventos/visitas
 * Similar a Google Calendar pero más simple y customizable
 */
export default function Calendar({ events = [], onEventClick, onDateClick }) {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [view, setView] = useState("month"); // month, week, day

    // Navegación
    const goToPrevious = () => {
        const newDate = new Date(currentDate);
        if (view === "month") newDate.setMonth(newDate.getMonth() - 1);
        else if (view === "week") newDate.setDate(newDate.getDate() - 7);
        else newDate.setDate(newDate.getDate() - 1);
        setCurrentDate(newDate);
    };

    const goToNext = () => {
        const newDate = new Date(currentDate);
        if (view === "month") newDate.setMonth(newDate.getMonth() + 1);
        else if (view === "week") newDate.setDate(newDate.getDate() + 7);
        else newDate.setDate(newDate.getDate() + 1);
        setCurrentDate(newDate);
    };

    const goToToday = () => {
        setCurrentDate(new Date());
    };

    // Generar días del mes
    const monthDays = useMemo(() => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();

        const days = [];

        // Días del mes anterior
        const prevMonthLastDay = new Date(year, month, 0).getDate();
        for (let i = startingDayOfWeek - 1; i >= 0; i--) {
            days.push({
                date: new Date(year, month - 1, prevMonthLastDay - i),
                isCurrentMonth: false
            });
        }

        // Días del mes actual
        for (let i = 1; i <= daysInMonth; i++) {
            days.push({
                date: new Date(year, month, i),
                isCurrentMonth: true
            });
        }

        // Días del siguiente mes
        const remainingDays = 42 - days.length; // 6 semanas * 7 días
        for (let i = 1; i <= remainingDays; i++) {
            days.push({
                date: new Date(year, month + 1, i),
                isCurrentMonth: false
            });
        }

        return days;
    }, [currentDate]);

    // Obtener eventos para una fecha específica
    const getEventsForDate = (date) => {
        return events.filter(event => {
            const eventDate = new Date(event.scheduled_date);
            return eventDate.toDateString() === date.toDateString();
        });
    };

    // Verificar si es hoy
    const isToday = (date) => {
        const today = new Date();
        return date.toDateString() === today.toDateString();
    };

    // Formato de fecha
    const formatMonth = () => {
        return currentDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    };

    // Colores por estado
    const getStatusColor = (status) => {
        const colors = {
            PLANNED: "bg-blue-500",
            IN_PROGRESS: "bg-yellow-500",
            COMPLETED: "bg-green-500"
        };
        return colors[status] || "bg-gray-500";
    };

    return (
        <div className="bg-card rounded-lg shadow-sm border border-border">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
                <div className="flex items-center gap-2">
                    <button
                        onClick={goToToday}
                        className="px-3 py-1.5 text-sm font-medium text-foreground 
                                 hover:bg-muted rounded-md transition-colors"
                    >
                        Hoy
                    </button>
                    <button
                        onClick={goToPrevious}
                        className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
                    >
                        <Icons.ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                        onClick={goToNext}
                        className="p-1.5 hover:bg-muted rounded-md"
                    >
                        <Icons.ChevronRight className="h-5 w-5" />
                    </button>
                </div>

                <h2 className="text-lg font-semibold text-foreground capitalize">
                    {formatMonth()}
                </h2>

                <div className="flex items-center gap-1 bg-muted p-1 rounded-lg">
                    <button
                        onClick={() => setView("month")}
                        className={`px-3 py-1 text-sm rounded-md transition-colors ${view === "month"
                            ? "bg-card shadow-sm"
                            : "hover:bg-card/50"
                            }`}
                    >
                        Mes
                    </button>
                </div>
            </div>

            {/* Calendar Grid */}
            <div className="p-4">
                {/* Días de la semana */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                    {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((day) => (
                        <div
                            key={day}
                            className="text-center text-sm font-medium text-muted-foreground py-2"
                        >
                            {day}
                        </div>
                    ))}
                </div>

                {/* Días del mes */}
                <div className="grid grid-cols-7 gap-1">
                    {monthDays.map((day, index) => {
                        const dayEvents = getEventsForDate(day.date);
                        const isTodayDate = isToday(day.date);

                        return (
                            <div
                                key={index}
                                onClick={() => onDateClick && onDateClick(day.date)}
                                className={`min-h-[120px] p-1 border border-border rounded-lg 
                                          hover:bg-muted/50 cursor-pointer transition-colors
                                          ${!day.isCurrentMonth ? 'opacity-40' : ''}
                                          ${isTodayDate ? 'bg-primary/10 border-primary' : ''}`}
                            >
                                <div className={`text-sm font-medium mb-1 ${isTodayDate
                                    ? 'text-primary'
                                    : 'text-foreground'
                                    }`}>
                                    {day.date.getDate()}
                                </div>

                                {/* Eventos del día */}
                                <div className="space-y-1">
                                    {dayEvents.slice(0, 2).map((event) => {
                                        const ownerName = event.property?.owner
                                            ? `${event.property.owner.first_name} ${event.property.owner.last_name}`
                                            : 'Sin propietario';
                                        const address = event.property?.address || 'Sin dirección';
                                        const neighborhood = event.property?.neighborhood?.name || 'Sin barrio';
                                        const time = new Date(event.scheduled_date).toLocaleTimeString('es-ES', {
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        });

                                        return (
                                            <div
                                                key={event.id}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onEventClick && onEventClick(event);
                                                }}
                                                className={`text-xs px-1.5 py-1 rounded text-white
                                                          hover:opacity-80 transition-opacity ${getStatusColor(event.status)}`}
                                                title={`${time} - ${ownerName} - ${address} - ${neighborhood}`}
                                            >
                                                <div className="text-left leading-tight space-y-0.5">
                                                    <div className="font-semibold">{time}</div>
                                                    <div className="truncate">{ownerName}</div>
                                                    <div className="truncate">{address}</div>
                                                    <div className="truncate">{neighborhood}</div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {dayEvents.length > 2 && (
                                        <div className="text-xs text-gray-500 dark:text-gray-400 px-1.5">
                                            +{dayEvents.length - 2} más
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Leyenda */}
            <div className="flex items-center justify-center gap-4 p-3 border-t border-gray-200 dark:border-gray-700 text-sm">
                <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded bg-blue-500"></div>
                    <span className="text-gray-600 dark:text-gray-400">Programada</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded bg-yellow-500"></div>
                    <span className="text-gray-600 dark:text-gray-400">En Progreso</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded bg-green-500"></div>
                    <span className="text-gray-600 dark:text-gray-400">Completada</span>
                </div>
            </div>
        </div>
    );
}
