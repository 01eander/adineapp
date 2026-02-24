import { useState, useEffect } from "react";
import { Package, Search, RefreshCw, AlertTriangle, CheckCircle2, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ExistenciaRow {
    codigo: string;
    descripcion: string;
    almacen: string;
    existencia: number;
    minimo: number;
    maximo: number;
    status: string;
}

export default function GerenciaExistencia() {
    const [searchQuery, setSearchQuery] = useState("");
    const [data, setData] = useState<ExistenciaRow[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [hanaStatus, setHanaStatus] = useState<string>('');

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const res = await fetch("http://localhost:3001/api/hana/existencia");
            const json = await res.json();
            setData(json.data || []);
            setHanaStatus(json.hana_status || 'UNKNOWN');
        } catch {
            setData([]);
            setHanaStatus('OFFLINE');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    const filtered = data.filter(r =>
        r.codigo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.descripcion?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const getStockBadge = (status: string) => {
        const base = "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider";
        switch (status) {
            case 'ok': return <span className={`${base} bg-emerald-500/10 text-emerald-600 border border-emerald-500/20`}><CheckCircle2 className="w-3 h-3" /> Normal</span>;
            case 'bajo': return <span className={`${base} bg-amber-500/10 text-amber-600 border border-amber-500/20`}><AlertTriangle className="w-3 h-3" /> Bajo</span>;
            case 'critico': return <span className={`${base} bg-rose-500/10 text-rose-600 border border-rose-500/20`}><AlertTriangle className="w-3 h-3" /> Crítico</span>;
            case 'agotado': return <span className={`${base} bg-rose-600/10 text-rose-700 border border-rose-600/30`}><AlertTriangle className="w-3 h-3" /> AGOTADO</span>;
            default: return <span className={`${base} bg-muted text-muted-foreground`}>{status}</span>;
        }
    };

    return (
        <div className="space-y-6 pb-12 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-border pb-6">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                        <Package className="w-8 h-8 text-primary" /> Existencia de Inventario
                    </h2>
                    <p className="text-muted-foreground mt-2">Niveles de stock en tiempo real — SAP HANA.</p>
                </div>
                <Button variant="outline" size="sm" onClick={fetchData} disabled={isLoading}>
                    <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} /> Sincronizar SAP
                </Button>
            </div>

            {hanaStatus === 'OFFLINE' && !isLoading && (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                    <WifiOff className="w-16 h-16 text-muted-foreground/30 mb-4" />
                    <h3 className="text-lg font-bold text-muted-foreground">SAP HANA no disponible</h3>
                    <p className="text-sm text-muted-foreground/70 mt-1">No se pudo conectar al servidor SAP HANA. Los datos estarán disponibles cuando se configure la conexión.</p>
                </div>
            )}

            {hanaStatus !== 'OFFLINE' && (
                <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-border bg-muted/20">
                        <div className="relative max-w-sm">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <input type="text" placeholder="Buscar por código o descripción..." className="w-full pl-9 pr-4 py-2 bg-background border border-input rounded-md text-sm" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-muted-foreground uppercase bg-muted/30 border-b border-border">
                                <tr>
                                    <th className="px-5 py-3.5 font-semibold">Código</th>
                                    <th className="px-5 py-3.5 font-semibold">Descripción</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">Existencia</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">Mínimo</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">Máximo</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">Nivel</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">Estado</th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading ? (
                                    <tr><td colSpan={7} className="px-6 py-12 text-center text-muted-foreground"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 opacity-50" />Consultando SAP HANA...</td></tr>
                                ) : filtered.length === 0 ? (
                                    <tr><td colSpan={7} className="px-6 py-12 text-center text-muted-foreground">Sin datos de existencia.</td></tr>
                                ) : filtered.map((r, i) => {
                                    const pct = r.maximo > 0 ? Math.min((r.existencia / r.maximo) * 100, 100) : 0;
                                    return (
                                        <tr key={i} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
                                            <td className="px-5 py-3 font-mono text-xs font-bold text-primary">{r.codigo}</td>
                                            <td className="px-5 py-3 font-medium">{r.descripcion}</td>
                                            <td className="px-5 py-3 text-center font-bold text-lg">{Number(r.existencia).toLocaleString()}</td>
                                            <td className="px-5 py-3 text-center text-muted-foreground">{r.minimo}</td>
                                            <td className="px-5 py-3 text-center text-muted-foreground">{r.maximo}</td>
                                            <td className="px-5 py-3">
                                                <div className="w-full bg-muted rounded-full h-2 max-w-[120px] mx-auto">
                                                    <div className={`h-2 rounded-full transition-all ${r.status === 'ok' ? 'bg-emerald-500' : r.status === 'bajo' ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${pct}%` }} />
                                                </div>
                                            </td>
                                            <td className="px-5 py-3 text-center">{getStockBadge(r.status)}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
