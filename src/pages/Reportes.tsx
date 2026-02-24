import { useState, useEffect } from "react";
import {
    FileBarChart,
    RefreshCw,
    TrendingUp,
    Users,
    ShoppingCart,
    WifiOff
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    AreaChart, Area, BarChart, Bar,
    XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer
} from 'recharts';

interface ChartPayload {
    labels: string[];
    data: number[];
    rpt_status: string;
}

const EMPTY: ChartPayload = { labels: [], data: [], rpt_status: '' };

async function fetchChart(endpoint: string): Promise<ChartPayload> {
    try {
        const res = await fetch(`http://localhost:3001/api/reportes/${endpoint}`);
        return await res.json();
    } catch {
        return { labels: [], data: [], rpt_status: 'OFFLINE' };
    }
}

export default function Reportes() {
    const [sales90, setSales90] = useState<ChartPayload>(EMPTY);
    const [topClients, setTopClients] = useState<ChartPayload>(EMPTY);
    const [bySeller, setBySeller] = useState<ChartPayload>(EMPTY);
    const [purch90, setPurch90] = useState<ChartPayload>(EMPTY);
    const [isLoading, setIsLoading] = useState(true);

    const isOffline = sales90.rpt_status === 'OFFLINE' && topClients.rpt_status === 'OFFLINE';

    const fetchAll = async () => {
        setIsLoading(true);
        const [s, tc, bs, p] = await Promise.all([
            fetchChart('sales90'),
            fetchChart('top_clients_90'),
            fetchChart('sales_by_seller'),
            fetchChart('purch90')
        ]);
        setSales90(s);
        setTopClients(tc);
        setBySeller(bs);
        setPurch90(p);
        setIsLoading(false);
    };

    useEffect(() => { fetchAll(); }, []);

    const toChartData = (payload: ChartPayload) =>
        payload.labels.map((label, i) => ({ label, value: payload.data[i] }));

    return (
        <div className="space-y-6 pb-12 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-border pb-6">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                        <FileBarChart className="w-8 h-8 text-primary" /> Reportes
                    </h2>
                    <p className="text-muted-foreground mt-2">Datos de ventas y compras desde la base SAP.</p>
                </div>
                <Button variant="outline" size="sm" onClick={fetchAll} disabled={isLoading}>
                    <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} /> Actualizar
                </Button>
            </div>

            {isOffline && !isLoading && (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                    <WifiOff className="w-16 h-16 text-muted-foreground/30 mb-4" />
                    <h3 className="text-lg font-bold text-muted-foreground">Base de reportes SAP no disponible</h3>
                    <p className="text-sm text-muted-foreground/70 mt-1 max-w-md">No se pudo conectar a la base de datos espejo de SAP. Configure las variables RPT_DB_* en el archivo .env para habilitar los reportes.</p>
                </div>
            )}

            {!isOffline && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    {/* 1. Ventas 90 días */}
                    <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                        <h3 className="font-bold text-base mb-1 flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-primary" /> Ventas Netas — Últimos 90 Días
                        </h3>
                        <p className="text-xs text-muted-foreground mb-4">Facturación neta diaria (facturas − NC − devoluciones)</p>
                        {isLoading ? (
                            <div className="h-64 flex items-center justify-center text-muted-foreground"><RefreshCw className="w-5 h-5 animate-spin mr-2" />Cargando...</div>
                        ) : sales90.data.length === 0 ? (
                            <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">Sin datos de ventas.</div>
                        ) : (
                            <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={toChartData(sales90)} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="gradSales" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" opacity={0.3} />
                                        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#9ca3af' }} interval="preserveStartEnd" />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#9ca3af' }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} width={55} />
                                        <Tooltip formatter={(val: number) => [`$${val.toLocaleString()}`, 'Venta Neta']} labelStyle={{ fontSize: 11, fontWeight: 'bold' }} contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }} />
                                        <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#gradSales)" />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                    {/* 2. Top Clientes */}
                    <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                        <h3 className="font-bold text-base mb-1 flex items-center gap-2">
                            <Users className="w-4 h-4 text-primary" /> Top Clientes — 90 Días
                        </h3>
                        <p className="text-xs text-muted-foreground mb-4">Ranking por venta neta acumulada</p>
                        {isLoading ? (
                            <div className="h-64 flex items-center justify-center text-muted-foreground"><RefreshCw className="w-5 h-5 animate-spin mr-2" />Cargando...</div>
                        ) : topClients.data.length === 0 ? (
                            <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">Sin datos de clientes.</div>
                        ) : (
                            <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={toChartData(topClients).slice(0, 10)} layout="vertical" margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" opacity={0.3} />
                                        <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#9ca3af' }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                                        <YAxis type="category" dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#9ca3af' }} width={120} />
                                        <Tooltip formatter={(val: number) => [`$${val.toLocaleString()}`, 'Venta Neta']} contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }} />
                                        <Bar dataKey="value" fill="#6366f1" radius={[0, 4, 4, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                    {/* 3. Ventas por Vendedor */}
                    <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                        <h3 className="font-bold text-base mb-1 flex items-center gap-2">
                            <Users className="w-4 h-4 text-emerald-600" /> Ventas por Asesor
                        </h3>
                        <p className="text-xs text-muted-foreground mb-4">Venta neta acumulada por vendedor</p>
                        {isLoading ? (
                            <div className="h-64 flex items-center justify-center text-muted-foreground"><RefreshCw className="w-5 h-5 animate-spin mr-2" />Cargando...</div>
                        ) : bySeller.data.length === 0 ? (
                            <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">Sin datos de asesores.</div>
                        ) : (
                            <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={toChartData(bySeller)} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" opacity={0.3} />
                                        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#9ca3af' }} interval={0} angle={-35} textAnchor="end" height={60} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#9ca3af' }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} width={55} />
                                        <Tooltip formatter={(val: number) => [`$${val.toLocaleString()}`, 'Venta Neta']} contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }} />
                                        <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                    {/* 4. Compras 90 días */}
                    <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                        <h3 className="font-bold text-base mb-1 flex items-center gap-2">
                            <ShoppingCart className="w-4 h-4 text-amber-600" /> Compras Netas — Últimos 90 Días
                        </h3>
                        <p className="text-xs text-muted-foreground mb-4">Tendencia diaria de compras</p>
                        {isLoading ? (
                            <div className="h-64 flex items-center justify-center text-muted-foreground"><RefreshCw className="w-5 h-5 animate-spin mr-2" />Cargando...</div>
                        ) : purch90.data.length === 0 ? (
                            <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">Sin datos de compras.</div>
                        ) : (
                            <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={toChartData(purch90)} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="gradPurch" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" opacity={0.3} />
                                        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#9ca3af' }} interval="preserveStartEnd" />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#9ca3af' }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} width={55} />
                                        <Tooltip formatter={(val: number) => [`$${val.toLocaleString()}`, 'Compra Neta']} labelStyle={{ fontSize: 11, fontWeight: 'bold' }} contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }} />
                                        <Area type="monotone" dataKey="value" stroke="#f59e0b" strokeWidth={2} fillOpacity={1} fill="url(#gradPurch)" />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>

                </div>
            )}
        </div>
    );
}
