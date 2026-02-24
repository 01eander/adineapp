import { useState, useEffect } from "react";
import { ShoppingCart, Search, RefreshCw, User, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PedidoRow {
    folio: string;
    cliente: string;
    asesor_code: string;
    fecha: string;
    items: number;
    total: number;
    estatus: string;
    surtido: number;
}

export default function GerenciaPedidos() {
    const [searchQuery, setSearchQuery] = useState("");
    const [data, setData] = useState<PedidoRow[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [hanaStatus, setHanaStatus] = useState<string>('');

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const res = await fetch("http://localhost:3001/api/hana/pedidos-abiertos");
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

    const filtered = data.filter(p =>
        p.folio?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.cliente?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const getStatBadge = (estatus: string) => {
        const base = "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider";
        if (estatus === 'Listo') return <span className={`${base} bg-emerald-500/10 text-emerald-600 border border-emerald-500/20`}>✓ Listo</span>;
        if (estatus === 'Parcial') return <span className={`${base} bg-amber-500/10 text-amber-600 border border-amber-500/20`}>◐ Parcial</span>;
        return <span className={`${base} bg-rose-500/10 text-rose-600 border border-rose-500/20`}>○ Sin surtir</span>;
    };

    return (
        <div className="space-y-6 pb-12 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-border pb-6">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                        <ShoppingCart className="w-8 h-8 text-primary" /> Pedidos Abiertos
                    </h2>
                    <p className="text-muted-foreground mt-2">Pedidos pendientes de surtir — SAP HANA.</p>
                </div>
                <Button variant="outline" size="sm" onClick={fetchData} disabled={isLoading}>
                    <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} /> Sincronizar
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
                            <input type="text" placeholder="Buscar pedido o cliente..." className="w-full pl-9 pr-4 py-2 bg-background border border-input rounded-md text-sm" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-muted-foreground uppercase bg-muted/30 border-b border-border">
                                <tr>
                                    <th className="px-5 py-3.5 font-semibold">Folio</th>
                                    <th className="px-5 py-3.5 font-semibold">Cliente</th>
                                    <th className="px-5 py-3.5 font-semibold">Asesor</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">Líneas</th>
                                    <th className="px-5 py-3.5 font-semibold text-right">Total</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">Surtido</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">Estado</th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading ? (
                                    <tr><td colSpan={7} className="px-6 py-12 text-center text-muted-foreground"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 opacity-50" />Consultando SAP HANA...</td></tr>
                                ) : filtered.length === 0 ? (
                                    <tr><td colSpan={7} className="px-6 py-12 text-center text-muted-foreground">Sin pedidos abiertos.</td></tr>
                                ) : filtered.map((p, i) => (
                                    <tr key={i} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
                                        <td className="px-5 py-3 font-mono text-xs font-bold text-primary">{p.folio}</td>
                                        <td className="px-5 py-3 font-medium">{p.cliente}</td>
                                        <td className="px-5 py-3 flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-muted-foreground" />{p.asesor_code}</td>
                                        <td className="px-5 py-3 text-center">{p.items}</td>
                                        <td className="px-5 py-3 text-right font-bold">${Number(p.total).toLocaleString()}</td>
                                        <td className="px-5 py-3">
                                            <div className="flex items-center gap-2 justify-center">
                                                <div className="w-16 bg-muted rounded-full h-2">
                                                    <div className={`h-2 rounded-full transition-all ${p.surtido >= 80 ? 'bg-emerald-500' : p.surtido >= 30 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${p.surtido}%` }} />
                                                </div>
                                                <span className="text-xs font-bold w-8">{p.surtido}%</span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3 text-center">{getStatBadge(p.estatus)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
