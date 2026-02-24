import {
    Users,
    UserCheck,
    UserX,
    Clock,
    TrendingUp,
    CalendarDays,
    Cake,
    Briefcase
} from "lucide-react";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    Legend
} from 'recharts';

// --- MOCK DATA ---
const weeklyAttendanceMock = [
    { day: 'Lun', asistencia: 95, faltas: 5 },
    { day: 'Mar', asistencia: 98, faltas: 2 },
    { day: 'Mié', asistencia: 94, faltas: 6 },
    { day: 'Jue', asistencia: 99, faltas: 1 },
    { day: 'Vie', asistencia: 85, faltas: 15 },
];

const departmentMock = [
    { name: 'Ventas', value: 45 },
    { name: 'Operaciones', value: 30 },
    { name: 'Administración', value: 15 },
    { name: 'Sistemas', value: 10 },
];

const upcomingBirthdays = [
    { name: "María Sánchez", date: "24 Feb", depto: "Ventas" },
    { name: "Juan Pérez", date: "28 Feb", depto: "Sistemas" },
    { name: "Ana López", date: "02 Mar", depto: "Operaciones" },
];

const pendingRequests = [
    { type: "Vacaciones", name: "Carlos Ruiz", dates: "12-15 Mar", status: "Pendiente" },
    { type: "Permiso Med.", name: "Laura Díaz", dates: "25 Feb", status: "Pendiente" },
];

// --- COMPONENT ---
export default function HR() {
    return (
        <div className="space-y-6 pb-12 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-border pb-6">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-primary">Recursos Humanos</h2>
                    <p className="text-muted-foreground mt-2">Panel gerencial de personal, asistencia y nómina (Datos Muestra).</p>
                </div>
            </div>

            {/* KPI Cards Top */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-card border border-border p-6 rounded-xl flex items-center justify-between shadow-sm">
                    <div>
                        <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">Headcount</p>
                        <h3 className="text-3xl font-bold">142</h3>
                        <p className="text-xs text-emerald-500 flex items-center mt-2 font-medium">
                            <TrendingUp className="w-3 h-3 mr-1" /> +3% este mes
                        </p>
                    </div>
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                        <Users className="w-6 h-6" />
                    </div>
                </div>

                <div className="bg-card border border-border p-6 rounded-xl flex items-center justify-between shadow-sm">
                    <div>
                        <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">Asistencia Hoy</p>
                        <h3 className="text-3xl font-bold text-emerald-600">92%</h3>
                        <p className="text-xs text-muted-foreground mt-2">131 de 142 presentes</p>
                    </div>
                    <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-600">
                        <UserCheck className="w-6 h-6" />
                    </div>
                </div>

                <div className="bg-card border border-border p-6 rounded-xl flex items-center justify-between shadow-sm">
                    <div>
                        <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">Retardos Sem.</p>
                        <h3 className="text-3xl font-bold text-amber-600">18</h3>
                        <p className="text-xs text-amber-600/70 flex items-center mt-2 font-medium">
                            <TrendingUp className="w-3 h-3 mr-1" /> +12% vs last week
                        </p>
                    </div>
                    <div className="w-12 h-12 bg-amber-500/10 rounded-full flex items-center justify-center text-amber-600">
                        <Clock className="w-6 h-6" />
                    </div>
                </div>

                <div className="bg-card border border-border p-6 rounded-xl flex items-center justify-between shadow-sm">
                    <div>
                        <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">Ausentismo</p>
                        <h3 className="text-3xl font-bold text-rose-600">5</h3>
                        <p className="text-xs text-muted-foreground mt-2">Personal con falta hoy</p>
                    </div>
                    <div className="w-12 h-12 bg-rose-500/10 rounded-full flex items-center justify-center text-rose-600">
                        <UserX className="w-6 h-6" />
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Chart Area */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                        <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-primary" />
                            Tendencia de Asistencia (Semana Actual)
                        </h3>
                        <div className="h-72 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={weeklyAttendanceMock} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorAsist" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="colorFalta" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" opacity={0.3} />
                                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} dy={10} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} dx={-10} />
                                    <Tooltip
                                        contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '13px' }} />
                                    <Area type="monotone" name="Asistencias %" dataKey="asistencia" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorAsist)" />
                                    <Area type="monotone" name="Faltas %" dataKey="faltas" stroke="#f43f5e" strokeWidth={3} fillOpacity={1} fill="url(#colorFalta)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                        <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                            <Briefcase className="w-5 h-5 text-primary" />
                            Distribución de Nómina por Área
                        </h3>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={departmentMock} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e5e7eb" opacity={0.3} />
                                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#374151', fontWeight: 500 }} dx={-10} />
                                    <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px' }} />
                                    <Bar dataKey="value" name="Empleados" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={24} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                {/* Side Panels */}
                <div className="space-y-6">
                    {/* Solicitudes */}
                    <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="font-bold text-lg flex items-center gap-2">
                                <CalendarDays className="w-5 h-5 text-primary" />
                                Solicitudes Pendientes
                            </h3>
                            <button className="text-xs font-bold text-primary hover:underline">Ver todas</button>
                        </div>

                        <div className="space-y-4">
                            {pendingRequests.map((req, i) => (
                                <div key={i} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors">
                                    <div>
                                        <p className="font-bold text-sm">{req.name}</p>
                                        <p className="text-xs text-muted-foreground flex items-center mt-1">
                                            <span className="font-medium text-foreground mr-1">{req.type}:</span> {req.dates}
                                        </p>
                                    </div>
                                    <span className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-600 rounded">
                                        {req.status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Cumpleaños */}
                    <div className="bg-card border border-border rounded-xl p-6 shadow-sm bg-gradient-to-br from-card to-primary/5">
                        <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
                            <Cake className="w-5 h-5 text-violet-500" />
                            Próximos Cumpleaños
                        </h3>

                        <div className="space-y-4">
                            {upcomingBirthdays.map((bday, i) => (
                                <div key={i} className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex flex-col items-center justify-center text-violet-600 border border-violet-500/20">
                                        <span className="text-lg font-bold leading-none">{bday.date.split(' ')[0]}</span>
                                        <span className="text-[10px] uppercase font-bold">{bday.date.split(' ')[1]}</span>
                                    </div>
                                    <div>
                                        <p className="font-bold text-sm">{bday.name}</p>
                                        <p className="text-xs text-muted-foreground">{bday.depto}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
