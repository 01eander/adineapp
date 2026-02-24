import { useState, useEffect } from "react";
import { Repeat, Search, RefreshCw, TrendingUp, TrendingDown, Minus, Building2, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FrecuenciaRow {
    codigo: string;
    descripcion: string;
    marca: string;
    frec_30d: number;
    frec_60d: number;
    frec_90d: number;
}

export default function GerenciaFrecuencia() {
    const [almacen, setAlmacen] = useState("01");
    const [searchQuery, setSearchQuery] = useState("");
    const [data, setData] = useState<FrecuenciaRow[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [hanaStatus, setHanaStatus] = useState<string>('');

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`http://localhost:3001/api/hana/frecuencia?whs=${almacen}`);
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

    useEffect(() => { fetchData(); }, [almacen]);

    const filtered = data.filter(r =>
        r.codigo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.descripcion?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.marca?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const getTrend = (r: FrecuenciaRow) => {
        if (r.frec_30d > r.frec_60d / 2) return <span className="inline-flex items-center gap-1 text-emerald-600 text-xs font-bold"><TrendingUp className="w-3.5 h-3.5" /> Alza</span>;
        if (r.frec_30d < r.frec_60d / 3) return <span className="inline-flex items-center gap-1 text-rose-500 text-xs font-bold"><TrendingDown className="w-3.5 h-3.5" /> Baja</span>;
        return <span className="inline-flex items-center gap-1 text-muted-foreground text-xs font-bold"><Minus className="w-3.5 h-3.5" /> Estable</span>;
    };

    return (
        <div className="space-y-6 pb-12 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-border pb-6">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                        <Repeat className="w-8 h-8 text-primary" /> Frecuencia de Movimiento
                    </h2>
                    <p className="text-muted-foreground mt-2">Análisis de rotación de productos por periodo — SAP HANA.</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-muted-foreground" />
                        <select className="px-3 py-2 bg-background border border-input rounded-md text-sm" value={almacen} onChange={e => setAlmacen(e.target.value)}>
                            <option value="01">Almacén 01</option>
                            <option value="02">Almacén 02</option>
                            <option value="03">Almacén 03</option>
                        </select>
                    </div>
                    <Button variant="outline" size="sm" onClick={fetchData} disabled={isLoading}>
                        <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} /> Actualizar
                    </Button>
                </div>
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
                    <div className="p-4 border-b border-border bg-muted/20 flex gap-4 items-center">
                        <div className="relative flex-1 max-w-sm">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <input type="text" placeholder="Buscar artículo o marca..." className="w-full pl-9 pr-4 py-2 bg-background border border-input rounded-md text-sm" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                        </div>
                        <span className="text-xs text-muted-foreground">{filtered.length} artículos</span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-muted-foreground uppercase bg-muted/30 border-b border-border">
                                <tr>
                                    <th className="px-5 py-3.5 font-semibold">Código</th>
                                    <th className="px-5 py-3.5 font-semibold">Descripción</th>
                                    <th className="px-5 py-3.5 font-semibold">Marca</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">30 días</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">60 días</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">90 días</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">Tendencia</th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoading ? (
                                    <tr><td colSpan={7} className="px-6 py-12 text-center text-muted-foreground"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 opacity-50" />Consultando SAP HANA...</td></tr>
                                ) : filtered.length === 0 ? (
                                    <tr><td colSpan={7} className="px-6 py-12 text-center text-muted-foreground">Sin datos de frecuencia para este almacén.</td></tr>
                                ) : filtered.map((r, i) => (
                                    <tr key={i} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
                                        <td className="px-5 py-3 font-mono text-xs font-bold text-primary">{r.codigo}</td>
                                        <td className="px-5 py-3 font-medium">{r.descripcion}</td>
                                        <td className="px-5 py-3"><span className="px-2 py-0.5 bg-muted rounded text-xs font-medium">{r.marca}</span></td>
                                        <td className="px-5 py-3 text-center font-bold">{r.frec_30d}</td>
                                        <td className="px-5 py-3 text-center font-bold">{r.frec_60d}</td>
                                        <td className="px-5 py-3 text-center font-bold">{r.frec_90d}</td>
                                        <td className="px-5 py-3 text-center">{getTrend(r)}</td>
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
