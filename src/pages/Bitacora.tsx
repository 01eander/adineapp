import { useState, useEffect } from "react";
import { Search, RefreshCw, Plus, Edit2, Trash2, Calendar, ListTodo, GanttChartSquare } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { BitacoraDialog } from "@/components/BitacoraDialog";
import { GanttView } from "@/components/GanttView";

export interface BitacoraEntry {
    id: number;
    actividad: string;
    responsable: string;
    fecha_inicio: string | null;
    fecha_termino: string | null;
    estatus: "en_progreso" | "finalizada" | "no_realizada";
    prioridad: "A" | "B" | "C" | "D";
    observaciones: string | null;
    created_at: string;
}

export default function Bitacora() {
    const [entries, setEntries] = useState<BitacoraEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");
    const [viewMode, setViewMode] = useState<"table" | "gantt">("table");

    // Filters
    const [filterResponsable, setFilterResponsable] = useState("");
    const [filterEstatus, setFilterEstatus] = useState("all");
    const [filterPrioridad, setFilterPrioridad] = useState("all");

    // Dialog state
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [entryToEdit, setEntryToEdit] = useState<BitacoraEntry | null>(null);

    const fetchData = async () => {
        setLoading(true);
        setErrorMsg("");
        try {
            const queryParams = new URLSearchParams();
            if (filterResponsable) queryParams.append("responsable", filterResponsable);
            if (filterEstatus !== "all") queryParams.append("estatus", filterEstatus);
            if (filterPrioridad !== "all") queryParams.append("prioridad", filterPrioridad);

            const res = await fetch(`http://localhost:3001/api/bitacora?${queryParams.toString()}`);
            if (!res.ok) throw new Error("Error de conexión con el backend");

            const data = await res.json();
            setEntries(Array.isArray(data) ? data : []);
        } catch (error: any) {
            console.error(error);
            setErrorMsg("No se pudieron cargar los datos de la bitácora.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [filterResponsable, filterEstatus, filterPrioridad]);

    const handleDelete = async (id: number) => {
        if (!window.confirm("¿Seguro que deseas eliminar esta tarea permanentemente?")) return;

        try {
            const res = await fetch(`http://localhost:3001/api/bitacora/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error("Error al eliminar la tarea");

            // Refetch
            fetchData();
        } catch (error) {
            console.error("Error eliminando:", error);
            alert("Ocurrió un error al eliminar.");
        }
    };

    const handleEdit = (entry: BitacoraEntry) => {
        setEntryToEdit(entry);
        setIsDialogOpen(true);
    };

    const handleCreateNew = () => {
        setEntryToEdit(null);
        setIsDialogOpen(true);
    };

    const getEstatusBadge = (estatus: string) => {
        switch (estatus) {
            case 'finalizada': return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20">Finalizada</Badge>;
            case 'en_progreso': return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20 hover:bg-blue-500/20">En Progreso</Badge>;
            case 'no_realizada': return <Badge className="bg-rose-500/10 text-rose-500 border-rose-500/20 hover:bg-rose-500/20">No Realizada</Badge>;
            default: return <Badge variant="outline">{estatus}</Badge>;
        }
    };

    const getPrioridadBadge = (prioridad: string) => {
        switch (prioridad) {
            case 'A': return <Badge className="bg-red-500 text-white hover:bg-red-600">A (Muy Alta)</Badge>;
            case 'B': return <Badge className="bg-orange-500 text-white hover:bg-orange-600">B (Alta)</Badge>;
            case 'C': return <Badge className="bg-yellow-500 text-white hover:bg-yellow-600">C (Media)</Badge>;
            case 'D': return <Badge className="bg-green-500 text-white hover:bg-green-600">D (Baja)</Badge>;
            default: return <Badge variant="outline">{prioridad}</Badge>;
        }
    };

    const displayDate = (dateString: string | null) => {
        if (!dateString) return "No definida";
        try {
            // Fix parsing by creating a date object that doesn't skew by timezone if full ISO
            const date = new Date(dateString);
            return format(date, "d 'de' MMM, yyyy", { locale: es });
        } catch {
            return dateString;
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Bitácora de Tareas</h2>
                    <p className="text-muted-foreground mt-2">Gestión y registro de actividades operativas y administrativas.</p>
                </div>
                <div className="flex gap-3">
                    <div className="hidden md:flex bg-muted p-1 rounded-md mr-2">
                        <button
                            onClick={() => setViewMode("table")}
                            className={`px-3 py-1.5 rounded-sm text-sm font-medium flex items-center gap-2 transition-all ${viewMode === "table" ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:bg-background/50 hover:text-foreground'}`}
                        >
                            <ListTodo className="w-4 h-4" />
                            Tabla
                        </button>
                        <button
                            onClick={() => setViewMode("gantt")}
                            className={`px-3 py-1.5 rounded-sm text-sm font-medium flex items-center gap-2 transition-all ${viewMode === "gantt" ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:bg-background/50 hover:text-foreground'}`}
                        >
                            <GanttChartSquare className="w-4 h-4" />
                            Gantt
                        </button>
                    </div>

                    <Button
                        variant="outline"
                        onClick={fetchData}
                        className="flex items-center gap-2"
                        disabled={loading}
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        Actualizar
                    </Button>
                    <Button onClick={handleCreateNew} className="flex items-center gap-2">
                        <Plus className="w-4 h-4" />
                        Nueva Tarea
                    </Button>
                </div>
            </div>

            {/* Selector de vista móvil */}
            <div className="md:hidden flex bg-muted p-1 rounded-md w-full">
                <button
                    onClick={() => setViewMode("table")}
                    className={`flex-1 px-3 py-2 rounded-sm text-sm font-medium flex justify-center items-center gap-2 transition-all ${viewMode === "table" ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:bg-background/50 hover:text-foreground'}`}
                >
                    <ListTodo className="w-4 h-4" />
                    Tabla
                </button>
                <button
                    onClick={() => setViewMode("gantt")}
                    className={`flex-1 px-3 py-2 rounded-sm text-sm font-medium flex justify-center items-center gap-2 transition-all ${viewMode === "gantt" ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:bg-background/50 hover:text-foreground'}`}
                >
                    <GanttChartSquare className="w-4 h-4" />
                    Gantt
                </button>
            </div>

            {errorMsg && (
                <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-md text-destructive text-sm font-medium">
                    {errorMsg}
                </div>
            )}

            <div className="bg-card border border-border rounded-lg shadow-sm mb-6">
                <div className="p-4 flex flex-col md:flex-row gap-4 bg-muted/30 rounded-lg">
                    <div className="flex-1 flex items-center gap-3 bg-background border border-input rounded-md px-3">
                        <Search className="w-5 h-5 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Buscar por responsable..."
                            value={filterResponsable}
                            onChange={(e) => setFilterResponsable(e.target.value)}
                            className="bg-transparent border-none focus:outline-none text-sm w-full py-2 placeholder:text-muted-foreground"
                        />
                    </div>

                    <Select value={filterEstatus} onValueChange={setFilterEstatus}>
                        <SelectTrigger className="w-full md:w-[180px]">
                            <SelectValue placeholder="Estatus" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todos los estatus</SelectItem>
                            <SelectItem value="en_progreso">En Progreso</SelectItem>
                            <SelectItem value="finalizada">Finalizada</SelectItem>
                            <SelectItem value="no_realizada">No Realizada</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select value={filterPrioridad} onValueChange={setFilterPrioridad}>
                        <SelectTrigger className="w-full md:w-[180px]">
                            <SelectValue placeholder="Prioridad" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Todas las prioridades</SelectItem>
                            <SelectItem value="A">Prioridad A</SelectItem>
                            <SelectItem value="B">Prioridad B</SelectItem>
                            <SelectItem value="C">Prioridad C</SelectItem>
                            <SelectItem value="D">Prioridad D</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {viewMode === "table" ? (
                <div className="bg-card border border-border rounded-lg shadow-sm overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                            <tr>
                                <th className="px-5 py-4 font-semibold w-[30%]">Actividad & Observaciones</th>
                                <th className="px-5 py-4 font-semibold">Responsable</th>
                                <th className="px-5 py-4 font-semibold">Prioridad</th>
                                <th className="px-5 py-4 font-semibold">Fechas</th>
                                <th className="px-5 py-4 font-semibold">Estatus</th>
                                <th className="px-5 py-4 font-semibold text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">
                                        <div className="flex justify-center items-center gap-2">
                                            <RefreshCw className="w-5 h-5 animate-spin" />
                                            Cargando bitácora...
                                        </div>
                                    </td>
                                </tr>
                            ) : entries.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-12 text-center">
                                        <div className="flex flex-col items-center text-muted-foreground">
                                            <Calendar className="w-10 h-10 mb-3 opacity-20" />
                                            <p className="font-medium">No se encontraron tareas</p>
                                            <p className="text-xs mt-1">Intenta ajustando los filtros de búsqueda o crea una nueva tarea.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                entries.map(entry => (
                                    <tr key={entry.id} className="hover:bg-muted/30 transition-colors group">
                                        <td className="px-5 py-4">
                                            <p className="font-medium text-foreground whitespace-pre-wrap line-clamp-2">{entry.actividad}</p>
                                            {entry.observaciones && (
                                                <p className="text-xs text-muted-foreground mt-1 line-clamp-1" title={entry.observaciones}>
                                                    {entry.observaciones}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-5 py-4 font-medium text-foreground/80">
                                            {entry.responsable}
                                        </td>
                                        <td className="px-5 py-4">
                                            {getPrioridadBadge(entry.prioridad)}
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="flex flex-col text-xs space-y-1">
                                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                                    <span className="w-2 h-2 rounded-full bg-blue-500/50"></span>
                                                    Inicio: {displayDate(entry.fecha_inicio)}
                                                </span>
                                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                                    <span className="w-2 h-2 rounded-full bg-orange-500/50"></span>
                                                    Fin: {displayDate(entry.fecha_termino)}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4">
                                            {getEstatusBadge(entry.estatus)}
                                        </td>
                                        <td className="px-5 py-4 text-right">
                                            <div className="flex justify-end items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => handleEdit(entry)}>
                                                    <Edit2 className="w-4 h-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(entry.id)}>
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            ) : (
                <GanttView entries={entries} />
            )}

            <BitacoraDialog
                open={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                entryToEdit={entryToEdit}
                onSaved={fetchData}
            />
        </div>
    );
}
