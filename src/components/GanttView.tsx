import { useMemo } from "react";
import { format, differenceInDays, addDays, startOfDay, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import type { BitacoraEntry } from "@/pages/Bitacora";
import { Calendar, User } from "lucide-react";

interface GanttViewProps {
    entries: BitacoraEntry[];
}

export function GanttView({ entries }: GanttViewProps) {
    // 1. Filtrar tareas que tengan fechas válidas
    const validTasks = useMemo(() => {
        return entries.filter(e => e.fecha_inicio && e.fecha_termino);
    }, [entries]);

    // 2. Calcular fecha mínima y máxima globales para definir la línea de tiempo (escala)
    const { startDate, totalDays, datesArray } = useMemo(() => {
        if (validTasks.length === 0) {
            return { startDate: new Date(), totalDays: 0, datesArray: [] };
        }

        let minD = startOfDay(parseISO(validTasks[0].fecha_inicio!));
        let maxD = startOfDay(parseISO(validTasks[0].fecha_termino!));

        validTasks.forEach(t => {
            const startD = startOfDay(parseISO(t.fecha_inicio!));
            const endD = startOfDay(parseISO(t.fecha_termino!));
            if (startD < minD) minD = startD;
            if (endD > maxD) maxD = endD;
        });

        // Add small padding (2 days before, 2 days after) for better visualization
        minD = addDays(minD, -2);
        maxD = addDays(maxD, 2);

        const days = differenceInDays(maxD, minD) + 1;
        const arr = Array.from({ length: days }).map((_, i) => addDays(minD, i));

        return { startDate: minD, totalDays: days, datesArray: arr };
    }, [validTasks]);

    // 3. Agrupar tareas por Responsable
    const groupedTasks = useMemo(() => {
        const groups: Record<string, BitacoraEntry[]> = {};
        validTasks.forEach(task => {
            const r = task.responsable || "Sin Asignar";
            if (!groups[r]) groups[r] = [];
            groups[r].push(task);
        });
        return groups;
    }, [validTasks]);

    if (validTasks.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-card border border-border rounded-lg text-muted-foreground">
                <Calendar className="w-12 h-12 mb-4 opacity-20" />
                <p className="font-medium text-lg text-foreground">Sin datos para la Vista Gantt</p>
                <p className="text-sm mt-1 max-w-sm text-center">
                    Las tareas deben tener una "Fecha de Inicio" y "Fecha de término" asignadas para poder mostrar temporalidad en el diagrama.
                </p>
            </div>
        );
    }

    const getColorForEstatus = (estatus: string) => {
        switch (estatus) {
            case 'finalizada': return 'bg-emerald-500 border-emerald-600 shadow-emerald-500/20';
            case 'en_progreso': return 'bg-blue-500 border-blue-600 shadow-blue-500/20';
            case 'no_realizada': return 'bg-rose-500 border-rose-600 shadow-rose-500/20';
            default: return 'bg-slate-500 border-slate-600 shadow-slate-500/20';
        }
    };

    return (
        <div className="bg-card border border-border rounded-lg shadow-sm overflow-hidden flex flex-col">
            {/* Contenedor escrolleable horizontalmente para el Gantt completo */}
            <div className="overflow-x-auto custom-scrollbar">

                {/* Cabecera del Tiempo (Time Scale Header) */}
                <div
                    className="flex border-b border-border bg-muted/30 select-none min-w-max"
                >
                    {/* Columna fija izquierda (Nombres) */}
                    <div className="w-[200px] shrink-0 p-4 font-semibold text-xs uppercase text-muted-foreground border-r border-border sticky left-0 z-20 bg-muted/95 backdrop-blur-sm">
                        Responsable / Actividad
                    </div>

                    {/* Columnas de Días */}
                    <div
                        className="flex"
                        style={{ width: `${totalDays * 40}px` }} // 40px por día
                    >
                        {datesArray.map((date, i) => {
                            const isToday = differenceInDays(startOfDay(new Date()), date) === 0;
                            return (
                                <div
                                    key={i}
                                    className={`w-[40px] flex shrink-0 flex-col items-center justify-center border-r border-border/50 text-[10px] ${isToday ? 'bg-primary/10 text-primary font-bold' : 'text-muted-foreground'}`}
                                >
                                    <span>{format(date, "MMM", { locale: es }).slice(0, 3)}</span>
                                    <span>{format(date, "dd")}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Cuerpo del Gantt */}
                <div className="flex flex-col min-w-max">
                    {Object.entries(groupedTasks).map(([responsable, tasks]) => (
                        <div key={responsable} className="flex border-b border-border/50 hover:bg-muted/10 group/row transition-colors">

                            {/* Celda del Responsable (Sticky Izquierda) */}
                            <div className="w-[200px] shrink-0 p-4 border-r border-border sticky left-0 z-10 bg-card group-hover/row:bg-accent/40 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] transition-colors flex items-start truncate pb-6">
                                <div className="flex items-center gap-2 text-sm font-medium">
                                    <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                        <User className="w-3.5 h-3.5" />
                                    </div>
                                    <span className="truncate" title={responsable}>{responsable}</span>
                                </div>
                            </div>

                            {/* Área de dibujo de tareas del Responsable */}
                            <div
                                className="relative py-3 grid grid-cols-1"
                                style={{ width: `${totalDays * 40}px` }}
                            >
                                {/* Grilla de fondo (lineas verticales guía) */}
                                <div className="absolute inset-0 flex pointer-events-none opacity-20">
                                    {datesArray.map((_, i) => (
                                        <div key={i} className="w-[40px] shrink-0 border-r border-border" />
                                    ))}
                                </div>

                                {/* Renderizado de las Barras (Tareas) */}
                                <div className="relative w-full h-full flex flex-col gap-2 z-10">
                                    {tasks.map((task) => {
                                        const startD = startOfDay(parseISO(task.fecha_inicio!));
                                        const endD = startOfDay(parseISO(task.fecha_termino!));

                                        // Calcular posicion: offset días desde inicio y tamaño (días duración + 1 incluyente)
                                        const offsetDays = differenceInDays(startD, startDate);
                                        const durationDays = differenceInDays(endD, startD) + 1;

                                        const leftPos = offsetDays * 40;
                                        const widthSize = durationDays * 40;

                                        return (
                                            <div
                                                key={task.id}
                                                className="relative w-full h-7 select-none"
                                            >
                                                <div
                                                    className={`absolute top-0 h-6 rounded-md shadow-sm border text-white flex items-center px-2 py-0.5 text-xs overflow-hidden cursor-default transition-transform hover:scale-[1.02] hover:z-20 ${getColorForEstatus(task.estatus)}`}
                                                    style={{
                                                        left: `${leftPos + 4}px`, // +4px padding aesthetic
                                                        width: `${Math.max(widthSize - 8, 20)}px`
                                                    }}
                                                    title={`[${format(startD, "dd MMM")} - ${format(endD, "dd MMM")}] ${task.actividad}`}
                                                >
                                                    <span className="truncate drop-shadow-md font-medium">{task.actividad}</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                        </div>
                    ))}
                </div>

            </div>

            <div className="p-3 border-t border-border bg-muted/20 text-xs text-muted-foreground flex gap-4 justify-end items-center">
                <span className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-blue-500 border border-blue-600"></div> En Progreso</span>
                <span className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-emerald-500 border border-emerald-600"></div> Finalizada</span>
                <span className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-rose-500 border border-rose-600"></div> No Realizada</span>
            </div>
        </div>
    );
}
