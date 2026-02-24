import {
    BarChart3,
    TrendingUp,
    ShoppingCart,
    Package,
    DollarSign,
    Users,
    ArrowUpRight,
    Activity
} from "lucide-react";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from 'recharts';

const ventasMensualMock = [
    { mes: 'Ene', ventas: 2400000, meta: 2800000 },
    { mes: 'Feb', ventas: 3100000, meta: 2900000 },
    { mes: 'Mar', ventas: 2800000, meta: 3000000 },
    { mes: 'Abr', ventas: 3500000, meta: 3100000 },
    { mes: 'May', ventas: 2900000, meta: 3200000 },
    { mes: 'Jun', ventas: 3800000, meta: 3300000 },
];

const topClientes = [
    { nombre: "Grupo Industrial del Norte", ventas: "$4,250,000", pct: 92 },
    { nombre: "Manufactura Avanzada SA", ventas: "$3,800,000", pct: 82 },
    { nombre: "PEMEX Refinación", ventas: "$2,100,000", pct: 58 },
    { nombre: "Cemex Concretos", ventas: "$1,900,000", pct: 52 },
];

export default function GerenciaPanel() {
    return (
        <div className="space-y-6 pb-12 animate-in fade-in duration-500">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-border pb-6">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-primary flex items-center gap-3">
                        <Activity className="w-8 h-8" />
                        Panel de Gerencia
                    </h2>
                    <p className="text-muted-foreground mt-2">Resumen ejecutivo de indicadores comerciales (Datos de muestra — SAP HANA).</p>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-card border border-border p-5 rounded-xl flex items-center justify-between shadow-sm">
                    <div>
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Ventas del Mes</p>
                        <h3 className="text-2xl font-bold">$3.8M</h3>
                        <p className="text-xs text-emerald-500 flex items-center mt-1.5 font-medium"><ArrowUpRight className="w-3 h-3 mr-0.5" />+15% vs meta</p>
                    </div>
                    <div className="w-11 h-11 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-600"><DollarSign className="w-5 h-5" /></div>
                </div>
                <div className="bg-card border border-border p-5 rounded-xl flex items-center justify-between shadow-sm">
                    <div>
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Pedidos Abiertos</p>
                        <h3 className="text-2xl font-bold text-amber-600">47</h3>
                        <p className="text-xs text-muted-foreground mt-1.5">$1.2M pendiente</p>
                    </div>
                    <div className="w-11 h-11 bg-amber-500/10 rounded-full flex items-center justify-center text-amber-600"><ShoppingCart className="w-5 h-5" /></div>
                </div>
                <div className="bg-card border border-border p-5 rounded-xl flex items-center justify-between shadow-sm">
                    <div>
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Existencia Total</p>
                        <h3 className="text-2xl font-bold">12,480</h3>
                        <p className="text-xs text-muted-foreground mt-1.5">SKUs con stock</p>
                    </div>
                    <div className="w-11 h-11 bg-sky-500/10 rounded-full flex items-center justify-center text-sky-600"><Package className="w-5 h-5" /></div>
                </div>
                <div className="bg-card border border-border p-5 rounded-xl flex items-center justify-between shadow-sm">
                    <div>
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Clientes Activos</p>
                        <h3 className="text-2xl font-bold">234</h3>
                        <p className="text-xs text-emerald-500 flex items-center mt-1.5 font-medium"><ArrowUpRight className="w-3 h-3 mr-0.5" />+8 este mes</p>
                    </div>
                    <div className="w-11 h-11 bg-violet-500/10 rounded-full flex items-center justify-center text-violet-600"><Users className="w-5 h-5" /></div>
                </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-card border border-border rounded-xl p-6 shadow-sm">
                    <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-primary" /> Ventas vs Meta (Semestre)
                    </h3>
                    <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={ventasMensualMock} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorVentas" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="colorMeta" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" opacity={0.3} />
                                <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#6b7280' }} dx={-10} tickFormatter={(v) => `$${(v / 1000000).toFixed(1)}M`} />
                                <Tooltip formatter={(val: number) => [`$${(val / 1000000).toFixed(2)}M`]} contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }} />
                                <Area type="monotone" name="Ventas" dataKey="ventas" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorVentas)" />
                                <Area type="monotone" name="Meta" dataKey="meta" stroke="#10b981" strokeWidth={2} strokeDasharray="5 5" fillOpacity={1} fill="url(#colorMeta)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                    <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                        <BarChart3 className="w-5 h-5 text-primary" /> Top Clientes
                    </h3>
                    <div className="space-y-4">
                        {topClientes.map((c, i) => (
                            <div key={i}>
                                <div className="flex justify-between items-baseline mb-1.5">
                                    <span className="text-sm font-semibold truncate max-w-[160px]">{c.nombre}</span>
                                    <span className="text-xs font-bold text-primary">{c.ventas}</span>
                                </div>
                                <div className="w-full bg-muted rounded-full h-2">
                                    <div className="h-2 rounded-full bg-gradient-to-r from-primary to-sky-400 transition-all duration-500" style={{ width: `${c.pct}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
