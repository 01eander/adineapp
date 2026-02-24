import { useState, useEffect } from "react";
import { ShieldCheck, Search, RefreshCw, User, FileText, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AuditoriaRow {
    id: number;
    fecha: string;
    usuario_id: string;
    accion: string;
    documento: string;
    detalle: string;
}

export default function GerenciaAuditoria() {
    const [searchQuery, setSearchQuery] = useState("");
    const [data, setData] = useState<AuditoriaRow[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [hanaStatus, setHanaStatus] = useState<string>('');

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const res = await fetch("http://localhost:3001/api/hana/auditoria");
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
        r.accion?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.documento?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.detalle?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-6 pb-12 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-border pb-6">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                        <ShieldCheck className="w-8 h-8 text-primary" /> Auditoría
                    </h2>
                    <p className="text-muted-foreground mt-2">Trazabilidad de movimientos sensibles en SAP.</p>
                </div>
                <Button variant="outline" size="sm" onClick={fetchData} disabled={isLoading}>
                    <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} /> Refrescar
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
                            <input type="text" placeholder="Buscar acción o documento..." className="w-full pl-9 pr-4 py-2 bg-background border border-input rounded-md text-sm" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                        </div>
                    </div>
                    <div className="divide-y divide-border/50">
                        {isLoading ? (
                            <div className="px-6 py-12 text-center text-muted-foreground"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 opacity-50" />Consultando SAP HANA...</div>
                        ) : filtered.length === 0 ? (
                            <div className="px-6 py-12 text-center text-muted-foreground">Sin registros de auditoría.</div>
                        ) : filtered.map(r => (
                            <div key={r.id} className="px-5 py-4 hover:bg-muted/10 transition-colors flex gap-4">
                                <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-muted-foreground shrink-0 mt-0.5">
                                    <User className="w-4 h-4" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-sm">Usuario #{r.usuario_id}</span>
                                        <span className="px-2 py-0.5 rounded border text-[10px] font-bold uppercase tracking-wider bg-muted text-muted-foreground border-border">{r.accion}</span>
                                        <span className="text-xs font-mono text-primary flex items-center gap-1"><FileText className="w-3 h-3" />{r.documento}</span>
                                    </div>
                                    <p className="text-sm text-muted-foreground mt-1">{r.detalle}</p>
                                    <span className="text-[11px] text-muted-foreground/70 mt-1 block">{r.fecha}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
