import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/UserContext";
import {
    Calendar,
    CheckCircle2,
    XCircle,
    Clock,
    AlertCircle,
    RefreshCw,
    Search,
    Plus,
    FileSignature,
    TrendingUp,
    CalendarDays,
    Palmtree,
    ShieldCheck,
    Ban
} from "lucide-react";
import { Button } from "@/components/ui/button";
import dayjs from "dayjs";

interface Solicitud {
    id: number;
    empleado_user_id: number;
    empleado_nombre_snapshot: string;
    sucursal: string;
    fecha_solicitud: string;
    fecha_inicio: string;
    fecha_fin: string;
    dias_solicitados: number;
    dias_habiles: number;
    observaciones: string | null;
    estatus: string;
    fuerza_mayor: number;
    obs_autorizador: string | null;
    creado_en: string;
}

interface SaldoInfo {
    saldo_actual: number;
    desglose: {
        fecha_ingreso: string;
        antiguedad_anios: number;
        generados_totales: number;
        consumidos_solicitudes: number;
        consumidos_historico: number;
        consumidos_suma: number;
    };
}

// --- NEW REQUEST MODAL ---
function NuevaSolicitudModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
    const { currentUser } = useAuth();
    const [fechaInicio, setFechaInicio] = useState("");
    const [fechaFin, setFechaFin] = useState("");
    const [observaciones, setObservaciones] = useState("");
    const [fuerzaMayor, setFuerzaMayor] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const canForceMayor = ['admin', 'manager', 'gerencia'].includes(currentUser.rol);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!fechaInicio || !fechaFin) return;
        setSubmitting(true);
        setError(null);

        try {
            const formData = new FormData();
            formData.append("empleado_user_id", String(currentUser.id));
            formData.append("sucursal", currentUser.sucursal || "N/A");
            formData.append("empleado_nombre_snapshot", currentUser.nombre);
            formData.append("fecha_inicio", fechaInicio);
            formData.append("fecha_fin", fechaFin);
            formData.append("observaciones", observaciones);
            formData.append("fuerza_mayor", String(fuerzaMayor));

            const res = await fetch("http://localhost:3001/api/rh/vacaciones/solicitud", {
                method: "POST",
                body: formData
            });

            if (!res.ok) {
                const d = await res.json();
                throw new Error(d.error || "Error al enviar solicitud.");
            }

            const data = await res.json();
            alert(data.message);
            onSuccess();
            onClose();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-card w-full max-w-lg rounded-2xl shadow-xl border border-border overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center p-6 border-b border-border bg-muted/30">
                    <div>
                        <h3 className="text-xl font-bold flex items-center gap-2">
                            <Palmtree className="w-5 h-5 text-emerald-500" /> Nueva Solicitud de Vacaciones
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">Define el rango de días que deseas solicitar.</p>
                    </div>
                    {!submitting && (
                        <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full">
                            <XCircle className="w-5 h-5" />
                        </Button>
                    )}
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {error && (
                        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 p-3 rounded-lg text-sm font-medium flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> <p>{error}</p>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1.5">Fecha Inicio</label>
                            <input type="date" className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary" value={fechaInicio} onChange={e => setFechaInicio(e.target.value)} required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1.5">Fecha Fin</label>
                            <input type="date" className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary" value={fechaFin} onChange={e => setFechaFin(e.target.value)} required />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1.5">Observaciones</label>
                        <textarea className="w-full px-3 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary min-h-[80px]" placeholder="Opcional: motivo o comentarios..." value={observaciones} onChange={e => setObservaciones(e.target.value)} />
                    </div>

                    {canForceMayor && (
                        <label className="flex items-center gap-3 p-3 rounded-lg border border-amber-500/20 bg-amber-500/5 cursor-pointer hover:bg-amber-500/10 transition-colors">
                            <input type="checkbox" checked={fuerzaMayor} onChange={e => setFuerzaMayor(e.target.checked)} className="w-4 h-4 accent-amber-500" />
                            <div>
                                <span className="text-sm font-bold text-amber-600">Fuerza Mayor</span>
                                <p className="text-[11px] text-muted-foreground">Omitir la regla de 3 días de anticipación.</p>
                            </div>
                        </label>
                    )}

                    <div className="pt-2 border-t border-border flex justify-end gap-3">
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancelar</Button>
                        <Button type="submit" disabled={submitting} className="min-w-[140px] shadow-md font-bold">
                            {submitting ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Enviando...</> : <><FileSignature className="w-4 h-4 mr-2" /> Solicitar</>}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}


// ==================== MAIN COMPONENT ====================
export default function VacacionesPanel() {
    const { currentUser } = useAuth();

    const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
    const [saldo, setSaldo] = useState<SaldoInfo | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);

    const isHR = ['admin', 'manager', 'gerencia', 'rh'].includes(currentUser.rol);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const [solRes, saldoRes] = await Promise.all([
                fetch("http://localhost:3001/api/rh/vacaciones/list"),
                fetch(`http://localhost:3001/api/rh/vacaciones/saldo/${currentUser.id}`)
            ]);

            if (solRes.ok) {
                const solData = await solRes.json();
                setSolicitudes(solData.data || []);
            }
            if (saldoRes.ok) {
                const saldoData = await saldoRes.json();
                setSaldo(saldoData);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    const handleAutorizar = async (id: number, nuevoEstatus: string) => {
        const obs = window.prompt(`Observaciones para ${nuevoEstatus}:`);
        if (obs === null) return;

        try {
            const res = await fetch(`http://localhost:3001/api/rh/vacaciones/autorizar/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_rol: currentUser.rol,
                    user_id: currentUser.id,
                    estatus: nuevoEstatus,
                    obs_autorizador: obs
                })
            });
            if (!res.ok) throw new Error("Fallo al autorizar.");
            alert(`Solicitud marcada como ${nuevoEstatus}.`);
            fetchData();
        } catch (e: any) {
            alert(e.message);
        }
    };

    const getStatusBadge = (estatus: string, fm: number) => {
        const base = "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider";
        switch (estatus) {
            case 'CAPTURADA': return <span className={`${base} bg-sky-500/10 text-sky-600 border border-sky-500/20`}><Clock className="w-3 h-3" /> PENDIENTE {fm ? '⚡' : ''}</span>;
            case 'APROBADA': return <span className={`${base} bg-emerald-500/10 text-emerald-600 border border-emerald-500/20`}><CheckCircle2 className="w-3 h-3" /> APROBADA</span>;
            case 'RECHAZADA': return <span className={`${base} bg-rose-500/10 text-rose-600 border border-rose-500/20`}><XCircle className="w-3 h-3" /> RECHAZADA</span>;
            case 'CANCELADA': return <span className={`${base} bg-muted text-muted-foreground border border-border`}><Ban className="w-3 h-3" /> CANCELADA</span>;
            case 'DISFRUTADA': return <span className={`${base} bg-violet-500/10 text-violet-600 border border-violet-500/20`}><Palmtree className="w-3 h-3" /> DISFRUTADA</span>;
            default: return <span className={`${base} bg-muted text-muted-foreground border border-border`}>{estatus}</span>;
        }
    };

    const filteredSolicitudes = solicitudes.filter(s =>
        (s.empleado_nombre_snapshot || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-6 pb-12 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                        <Calendar className="w-8 h-8 text-primary" /> Panel de Vacaciones
                    </h2>
                    <p className="text-muted-foreground mt-2">Solicitudes, saldos LFT y aprobaciones de tiempo libre.</p>
                </div>
                <div className="flex gap-3">
                    <Button variant="outline" onClick={fetchData} disabled={isLoading}>
                        <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} /> Actualizar
                    </Button>
                    <Button onClick={() => setIsModalOpen(true)} className="shadow-md">
                        <Plus className="w-4 h-4 mr-2" /> Nueva Solicitud
                    </Button>
                </div>
            </div>

            {/* KPI Cards */}
            {saldo && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-card border border-border p-5 rounded-xl flex items-center justify-between shadow-sm">
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Saldo Disponible</p>
                            <h3 className="text-3xl font-bold text-emerald-600">{saldo.saldo_actual}</h3>
                            <p className="text-[11px] text-muted-foreground mt-1">Días hábiles para usar</p>
                        </div>
                        <div className="w-11 h-11 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-600"><Palmtree className="w-5 h-5" /></div>
                    </div>
                    <div className="bg-card border border-border p-5 rounded-xl flex items-center justify-between shadow-sm">
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Antigüedad</p>
                            <h3 className="text-3xl font-bold">{saldo.desglose.antiguedad_anios}</h3>
                            <p className="text-[11px] text-muted-foreground mt-1">Años desde {dayjs(saldo.desglose.fecha_ingreso).format('DD/MMM/YYYY')}</p>
                        </div>
                        <div className="w-11 h-11 bg-primary/10 rounded-full flex items-center justify-center text-primary"><TrendingUp className="w-5 h-5" /></div>
                    </div>
                    <div className="bg-card border border-border p-5 rounded-xl flex items-center justify-between shadow-sm">
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Total Generado (LFT)</p>
                            <h3 className="text-3xl font-bold">{saldo.desglose.generados_totales}</h3>
                            <p className="text-[11px] text-muted-foreground mt-1">Acumulado legal</p>
                        </div>
                        <div className="w-11 h-11 bg-sky-500/10 rounded-full flex items-center justify-center text-sky-600"><CalendarDays className="w-5 h-5" /></div>
                    </div>
                    <div className="bg-card border border-border p-5 rounded-xl flex items-center justify-between shadow-sm">
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Total Consumido</p>
                            <h3 className="text-3xl font-bold text-amber-600">{saldo.desglose.consumidos_suma}</h3>
                            <p className="text-[11px] text-muted-foreground mt-1">Solicitudes ({saldo.desglose.consumidos_solicitudes}) + Histórico ({saldo.desglose.consumidos_historico})</p>
                        </div>
                        <div className="w-11 h-11 bg-amber-500/10 rounded-full flex items-center justify-center text-amber-600"><ShieldCheck className="w-5 h-5" /></div>
                    </div>
                </div>
            )}

            {/* TABLE */}
            <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden flex flex-col">
                <div className="p-4 border-b border-border bg-muted/20 flex flex-col sm:flex-row gap-4 justify-between items-center">
                    <div className="relative w-full sm:w-72">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <input type="text" placeholder="Buscar empleado..." className="w-full pl-9 pr-4 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                    </div>
                    <p className="text-xs text-muted-foreground">{filteredSolicitudes.length} solicitudes encontradas</p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-muted-foreground uppercase bg-muted/30 border-b border-border">
                            <tr>
                                <th className="px-5 py-3.5 font-semibold">Empleado</th>
                                <th className="px-5 py-3.5 font-semibold">Periodo Solicitado</th>
                                <th className="px-5 py-3.5 font-semibold text-center">Días Háb.</th>
                                <th className="px-5 py-3.5 font-semibold">Estatus</th>
                                <th className="px-5 py-3.5 font-semibold">Observaciones</th>
                                {isHR && <th className="px-5 py-3.5 font-semibold text-right">Acciones</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 opacity-50" />Cargando solicitudes...</td></tr>
                            ) : filteredSolicitudes.length === 0 ? (
                                <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground"><Calendar className="w-12 h-12 mx-auto mb-3 opacity-20" />No hay solicitudes registradas.</td></tr>
                            ) : (
                                filteredSolicitudes.map(sol => (
                                    <tr key={sol.id} className="border-b border-border/50 hover:bg-muted/10 transition-colors whitespace-nowrap">
                                        <td className="px-5 py-3">
                                            <div className="flex items-center gap-2">
                                                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-[10px]">
                                                    {(sol.empleado_nombre_snapshot || '?').substring(0, 2).toUpperCase()}
                                                </div>
                                                <div>
                                                    <span className="font-semibold text-sm">{sol.empleado_nombre_snapshot}</span>
                                                    <span className="block text-[10px] text-muted-foreground uppercase">{sol.sucursal}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3 text-sm">
                                            <span className="font-medium">{dayjs(sol.fecha_inicio).format('DD MMM')}</span>
                                            <span className="text-muted-foreground mx-1">→</span>
                                            <span className="font-medium">{dayjs(sol.fecha_fin).format('DD MMM YYYY')}</span>
                                        </td>
                                        <td className="px-5 py-3 text-center">
                                            <span className="font-bold text-lg">{sol.dias_habiles ?? sol.dias_solicitados}</span>
                                        </td>
                                        <td className="px-5 py-3">
                                            {getStatusBadge(sol.estatus, sol.fuerza_mayor)}
                                        </td>
                                        <td className="px-5 py-3">
                                            <span className="text-xs text-muted-foreground truncate max-w-[180px] block" title={sol.observaciones || ''}>
                                                {sol.observaciones || '-'}
                                            </span>
                                            {sol.obs_autorizador && <span className="text-[10px] text-violet-500 mt-0.5 block">RH: {sol.obs_autorizador}</span>}
                                        </td>
                                        {isHR && (
                                            <td className="px-5 py-3 text-right">
                                                {sol.estatus === 'CAPTURADA' && (
                                                    <div className="flex gap-1.5 justify-end">
                                                        <Button variant="ghost" size="sm" className="h-7 text-[11px] text-emerald-600 hover:bg-emerald-500/10" onClick={() => handleAutorizar(sol.id, 'APROBADA')}>
                                                            <CheckCircle2 className="w-3 h-3 mr-1" /> Aprobar
                                                        </Button>
                                                        <Button variant="ghost" size="sm" className="h-7 text-[11px] text-rose-500 hover:bg-rose-500/10" onClick={() => handleAutorizar(sol.id, 'RECHAZADA')}>
                                                            <XCircle className="w-3 h-3 mr-1" /> Rechazar
                                                        </Button>
                                                    </div>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {isModalOpen && <NuevaSolicitudModal onClose={() => setIsModalOpen(false)} onSuccess={fetchData} />}
        </div>
    );
}
