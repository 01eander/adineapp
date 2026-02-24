import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/UserContext";
import {
    Clock,
    Upload,
    AlertCircle,
    CheckCircle2,
    XCircle,
    CalendarRange,
    FileSpreadsheet,
    Wrench,
    RefreshCw,
    Search
} from "lucide-react";
import { Button } from "@/components/ui/button";
import dayjs from "dayjs";
import AsistenciasImportModal from "./AsistenciasImportModal";

interface AsistenciaDia {
    id: number;
    user_id: number;
    hik_id: string;
    fecha: string;
    tipo_dia: string;
    entrada: string | null;
    salida: string | null;
    minutos_tarde: number;
    minutos_antes_salida: number;
    estatus: string;
    detalle: string | null;
    bono_calc: number;
    bono_override: number | null;
    user_nombre: string;
    user_sucursal: string;
}

export default function Asistencias() {
    const { currentUser, isManager } = useAuth();

    const [prenomina, setPrenomina] = useState<AsistenciaDia[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedMonth, setSelectedMonth] = useState(dayjs().format('YYYY-MM'));
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);

    const hasAccess = ['admin', 'manager', 'gerencia', 'rh'].includes(currentUser.rol);

    const fetchPrenomina = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const start = dayjs(selectedMonth).startOf('month').format('YYYY-MM-DD');
            const end = dayjs(selectedMonth).endOf('month').format('YYYY-MM-DD');

            const res = await fetch(`http://localhost:3001/api/rh/prenomina?user_rol=${currentUser.rol}&start_date=${start}&end_date=${end}`);
            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || "Ocurrió un error al cargar la prenómina.");
            }
            const data = await res.json();
            setPrenomina(data);
        } catch (e: any) {
            console.error(e.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (hasAccess) fetchPrenomina();
    }, [selectedMonth, currentUser.rol]);

    const handleOverride = async (id: number) => {
        const motivo = window.prompt("Justifique el perdón de esta incidencia (obligatorio):");
        if (!motivo) return;

        try {
            const res = await fetch(`http://localhost:3001/api/rh/prenomina/override/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_rol: currentUser.rol,
                    user_id: currentUser.id, // Who is overriding
                    motivo
                })
            });

            if (!res.ok) throw new Error("Fallo al procesar el Override.");

            alert("Bono y Asistencia justificados correctamente.");
            fetchPrenomina();

        } catch (e: any) {
            alert(e.message);
        }
    };

    if (!hasAccess) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4">
                <AlertCircle className="w-16 h-16 text-rose-500/50" />
                <h2 className="text-2xl font-bold">Acceso Restringido</h2>
                <p className="text-muted-foreground">Este módulo está reservado para RRHH y Gerencia.</p>
            </div>
        );
    }

    const filteredPrenomina = prenomina.filter(p =>
        (p.user_nombre && p.user_nombre.toLowerCase().includes(searchQuery.toLowerCase())) ||
        p.hik_id.includes(searchQuery)
    );

    const getStatusBadge = (estatus: string, bonoCalc: number, bonoOverride: number | null) => {
        if (bonoOverride === 1 || estatus === 'OK_MANUAL') {
            return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-violet-500/10 text-violet-600 border border-violet-500/20"><Wrench className="w-3 h-3" /> PERDONADO</span>;
        }
        switch (estatus) {
            case 'OK': return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"><CheckCircle2 className="w-3 h-3" /> OK</span>;
            case 'FALTA': return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-500/10 text-rose-600 border border-rose-500/20"><XCircle className="w-3 h-3" /> FALTA</span>;
            case 'RETARDO': return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-600 border border-amber-500/20"><AlertCircle className="w-3 h-3" /> RETARDO</span>;
            case 'ERROR_CHECO': return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-orange-500/10 text-orange-600 border border-orange-500/20"><Clock className="w-3 h-3" /> SIN SALIDA</span>;
            case 'PERMISO': return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-sky-500/10 text-sky-600 border border-sky-500/20"><CalendarRange className="w-3 h-3" /> PERMISO</span>;
            default: return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-muted text-muted-foreground border border-border">{estatus}</span>;
        }
    };

    return (
        <div className="space-y-6 pb-12">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Gestor de Asistencias</h2>
                    <p className="text-muted-foreground mt-2">Centro de cálculo de prenómina e integrador HikVision.</p>
                </div>
                <div className="flex gap-3">
                    <Button variant="outline" onClick={fetchPrenomina} disabled={isLoading}>
                        <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} /> Actualizar
                    </Button>
                    <Button onClick={() => setIsImportModalOpen(true)} className="shadow-md">
                        <Upload className="w-4 h-4 mr-2" /> Importar Reloj
                    </Button>
                </div>
            </div>

            <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden flex flex-col">
                {/* TOOLBAR */}
                <div className="p-4 border-b border-border bg-muted/20 flex flex-col sm:flex-row gap-4 justify-between items-center">
                    <div className="relative w-full sm:w-72">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Buscar empleado o ID..."
                            className="w-full pl-9 pr-4 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                        <label className="text-sm font-medium whitespace-nowrap text-muted-foreground">Periodo Analizado:</label>
                        <input
                            type="month"
                            className="w-full sm:w-auto px-3 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                        />
                    </div>
                </div>

                {/* TABLE */}
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-muted-foreground uppercase bg-muted/30 border-b border-border">
                            <tr>
                                <th className="px-6 py-4 font-semibold">Fecha</th>
                                <th className="px-6 py-4 font-semibold">Empleado</th>
                                <th className="px-6 py-4 font-semibold">Punches (E - S)</th>
                                <th className="px-6 py-4 font-semibold text-center">Tarde (Min)</th>
                                <th className="px-6 py-4 font-semibold">Resolución / Estado</th>
                                <th className="px-6 py-4 font-semibold text-center">Bono</th>
                                <th className="px-6 py-4 font-semibold text-right">Acción</th>
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-muted-foreground">
                                        <div className="flex justify-center mb-2"><RefreshCw className="w-6 h-6 animate-spin opacity-50" /></div>
                                        Calculando algoritmo de prenómina...
                                    </td>
                                </tr>
                            ) : filteredPrenomina.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-muted-foreground">
                                        <FileSpreadsheet className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                        La matriz se encuentra vacía para este periodo o filtro seleccionado.
                                    </td>
                                </tr>
                            ) : (
                                filteredPrenomina.map((row) => (
                                    <tr key={row.id} className="border-b border-border/50 hover:bg-muted/10 transition-colors whitespace-nowrap">
                                        <td className="px-6 py-3 font-medium">{dayjs(row.fecha).format('DD MMM / ddd')}</td>
                                        <td className="px-6 py-3">
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-[10px]">
                                                    {row.user_nombre ? row.user_nombre.substring(0, 2).toUpperCase() : '?'}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="font-semibold">{row.user_nombre || `HIK ID: ${row.hik_id}`}</span>
                                                    {row.user_sucursal && <span className="text-[10px] text-muted-foreground uppercase">{row.user_sucursal}</span>}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-3 text-muted-foreground font-mono text-xs">
                                            {row.entrada ? row.entrada.substring(0, 5) : '--:--'} - {row.salida ? row.salida.substring(0, 5) : '--:--'}
                                        </td>
                                        <td className="px-6 py-3 text-center">
                                            {row.minutos_tarde > 0 ? (
                                                <span className="font-bold text-rose-500">{row.minutos_tarde} min</span>
                                            ) : <span className="text-muted-foreground/50">-</span>}
                                        </td>
                                        <td className="px-6 py-3">
                                            <div className="flex flex-col gap-1 items-start">
                                                {getStatusBadge(row.estatus, row.bono_calc, row.bono_override)}
                                                {row.detalle && <span className="text-[10px] text-muted-foreground truncate max-w-[150px]" title={row.detalle}>{row.detalle}</span>}
                                            </div>
                                        </td>
                                        <td className="px-6 py-3 text-center">
                                            {row.bono_calc === 1 ? (
                                                <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto" />
                                            ) : (
                                                <XCircle className="w-5 h-5 text-rose-300 mx-auto" />
                                            )}
                                        </td>
                                        <td className="px-6 py-3 text-right">
                                            {row.bono_calc === 0 && ['admin', 'manager', 'gerencia'].includes(currentUser.rol) && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 text-[11px] text-violet-600 hover:text-violet-700 hover:bg-violet-500/10"
                                                    onClick={() => handleOverride(row.id)}
                                                >
                                                    <Wrench className="w-3 h-3 mr-1" /> Override
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {isImportModalOpen && (
                <AsistenciasImportModal
                    onClose={() => setIsImportModalOpen(false)}
                    onSuccess={fetchPrenomina}
                />
            )}
        </div>
    );
}
