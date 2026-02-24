import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/UserContext";
import { Plus, PackageSearch, Eye, Edit, Trash2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import 'dayjs/locale/es';

dayjs.locale('es');

interface Prestamo {
    id: number;
    padre_clave: string;
    padre_desc: string;
    cliente: string;
    asesor_nombre: string;
    fecha_prestamo: string;
    fecha_retorno_prevista: string;
    fecha_retorno_real: string | null;
    estatus: string;
}

export default function PrestamoMaterial() {
    const { currentUser, isManager } = useAuth();
    const navigate = useNavigate();
    const [prestamos, setPrestamos] = useState<Prestamo[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchPrestamos = async () => {
        setIsLoading(true);
        setError(null);
        try {
            // Pasamos el ID y Rol para que el backend filtre si es 'Asesor'
            const params = new URLSearchParams({
                user_rol: currentUser.rol,
                user_id: String(currentUser.id)
            });

            const res = await fetch(`http://localhost:3001/api/prestamos?${params.toString()}`);
            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || "Ocurrió un error al cargar los préstamos.");
            }
            const data = await res.json();
            setPrestamos(data);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchPrestamos();
    }, [currentUser.id, currentUser.rol]);

    const handleDelete = async (id: number) => {
        if (!isManager) {
            alert("Acceso denegado: Solo directivos pueden eliminar registros físicos.");
            return;
        }

        if (window.confirm("¿Seguro que deseas eliminar este préstamo y todas sus piezas de manera permanente?")) {
            try {
                const res = await fetch(`http://localhost:3001/api/prestamos/${id}`, {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ user_rol: currentUser.rol })
                });

                if (!res.ok) {
                    const data = await res.json();
                    throw new Error(data.error || "Error al eliminar");
                }

                setPrestamos(prev => prev.filter(p => p.id !== id));
            } catch (e: any) {
                alert(e.message);
            }
        }
    };

    return (
        <div className="space-y-6 pb-12">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Préstamo de Material</h2>
                    <p className="text-muted-foreground mt-2">Control interno de salidas y retornos de equipo de demostración y pruebas.</p>
                </div>
                {isManager && (
                    <Button onClick={() => navigate("/herramientas/prestamo-material/nuevo")} className="shadow-sm">
                        <Plus className="w-4 h-4 mr-2" />
                        Nueva Salida
                    </Button>
                )}
            </div>

            {error && (
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 p-4 rounded-lg flex items-center gap-3">
                    <ShieldAlert className="w-5 h-5 shrink-0" />
                    <p className="text-sm font-medium">{error}</p>
                </div>
            )}

            <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-muted text-muted-foreground text-xs uppercase font-semibold">
                            <tr>
                                <th className="px-5 py-4">ID / Kit</th>
                                <th className="px-5 py-4">Cliente</th>
                                <th className="px-5 py-4 hidden md:table-cell">Asesor Responsable</th>
                                <th className="px-5 py-4">Fechas</th>
                                <th className="px-5 py-4">Estatus</th>
                                <th className="px-5 py-4 text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {isLoading ? (
                                <tr><td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">Cargando bitácora de préstamos...</td></tr>
                            ) : prestamos.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">
                                        <div className="flex flex-col items-center">
                                            <PackageSearch className="w-12 h-12 mb-3 opacity-20" />
                                            <p className="text-lg font-medium text-foreground">Sin préstamos activos</p>
                                            <p>No se encontró historial en el sistema bajo tus permisos.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                prestamos.map(p => (
                                    <tr key={p.id} className="hover:bg-muted/50 transition-colors">
                                        <td className="px-5 py-4">
                                            <span className="font-semibold text-primary block">#{p.id} - {p.padre_clave}</span>
                                            <span className="text-xs text-muted-foreground line-clamp-1">{p.padre_desc}</span>
                                        </td>
                                        <td className="px-5 py-4 font-medium">{p.cliente}</td>
                                        <td className="px-5 py-4 hidden md:table-cell text-muted-foreground">{p.asesor_nombre}</td>
                                        <td className="px-5 py-4">
                                            <div className="flex flex-col gap-1 text-xs">
                                                <span className="text-emerald-600 dark:text-emerald-400">↑ {dayjs(p.fecha_prestamo).format('DD MMM, YYYY')}</span>
                                                <span className="text-amber-600 dark:text-amber-400">
                                                    ↓ {p.fecha_retorno_prevista ? dayjs(p.fecha_retorno_prevista).format('DD MMM, YYYY') : 'Sin fecha'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider
                                                ${p.estatus.toLowerCase() === 'retornado' ? 'bg-emerald-500/10 text-emerald-600' :
                                                    p.estatus.toLowerCase() === 'prestado' ? 'bg-blue-500/10 text-blue-600' :
                                                        'bg-amber-500/10 text-amber-600'}`
                                            }>
                                                {p.estatus}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-right">
                                            <div className="flex justify-end items-center gap-2">
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => navigate(`/herramientas/prestamo-material/${p.id}`)}>
                                                    <Eye className="w-4 h-4" />
                                                </Button>

                                                {isManager && (
                                                    <>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-blue-500" onClick={() => navigate(`/herramientas/prestamo-material/edit/${p.id}`)}>
                                                            <Edit className="w-4 h-4" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10" onClick={() => handleDelete(p.id)}>
                                                            <Trash2 className="w-4 h-4" />
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
