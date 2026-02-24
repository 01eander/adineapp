import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/UserContext";
import { Save, Trash2, ShieldAlert, ArrowLeft, PackageCheck, Eye, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";

export default function PrestamoMaterialDetail() {
    const { id } = useParams();
    const { currentUser, isManager } = useAuth();
    const navigate = useNavigate();

    const [prestamo, setPrestamo] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Edit Form State
    const [isEditing, setIsEditing] = useState(false);
    const [estatus, setEstatus] = useState("");
    const [obsRetorno, setObsRetorno] = useState("");
    const [fechaRetornoReal, setFechaRetornoReal] = useState("");

    const fetchDetail = async () => {
        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                user_rol: currentUser.rol,
                user_id: String(currentUser.id)
            });

            const res = await fetch(`http://localhost:3001/api/prestamos/${id}?${params.toString()}`);
            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || "No se pudo cargar el detalle del préstamo.");
            }

            const data = await res.json();
            setPrestamo(data);
            setEstatus(data.estatus);
            setObsRetorno(data.obs_retorno || "");
            setFechaRetornoReal(data.fecha_retorno_real || dayjs().format('YYYY-MM-DD'));

        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (id) fetchDetail();
    }, [id]);

    const handleUpdate = async () => {
        if (!isManager) return;

        try {
            const res = await fetch(`http://localhost:3001/api/prestamos/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_rol: currentUser.rol,
                    estatus,
                    fecha_retorno_real: estatus === 'Retornado' ? fechaRetornoReal : null,
                    obs_retorno: obsRetorno
                })
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error);
            }

            alert("Actualización guardada con éxito.");
            setIsEditing(false);
            fetchDetail();

        } catch (error: any) {
            alert(error.message);
        }
    };

    if (isLoading) return <div className="p-12 text-center text-muted-foreground animate-pulse">Cargando expediente...</div>;

    if (error) return (
        <div className="p-12 text-center text-rose-500 max-w-lg mx-auto space-y-4">
            <ShieldAlert className="w-16 h-16 mx-auto opacity-50" />
            <h3 className="text-xl font-bold">Acceso Restringido o No Encontrado</h3>
            <p>{error}</p>
            <Button onClick={() => navigate("/herramientas/prestamo-material")} variant="outline" className="mt-4">
                <ArrowLeft className="w-4 h-4 mr-2" /> Volver a la bitácora
            </Button>
        </div>
    );

    if (!prestamo) return null;

    const isRetornado = prestamo.estatus.toLowerCase() === 'retornado';

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-20">
            {/* Header / Actions */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-6">
                <div className="flex items-center gap-3">
                    <Button variant="ghost" size="icon" onClick={() => navigate("/herramientas/prestamo-material")}>
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <div>
                        <div className="flex items-center gap-3">
                            <h2 className="text-3xl font-bold tracking-tight">Préstamo #{prestamo.id}</h2>
                            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider
                                ${isRetornado ? 'bg-emerald-500/10 text-emerald-600' :
                                    prestamo.estatus.toLowerCase() === 'prestado' ? 'bg-blue-500/10 text-blue-600' :
                                        'bg-amber-500/10 text-amber-600'}`
                            }>
                                {prestamo.estatus}
                            </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">Registrado el {dayjs(prestamo.created_at).format('DD/MM/YYYY hh:mm A')} por {prestamo.creado_por}</p>
                    </div>
                </div>

                {isManager && !isEditing && !isRetornado && (
                    <Button onClick={() => setIsEditing(true)} className="shadow-sm">
                        <PackageCheck className="w-4 h-4 mr-2" /> Recibir Retorno
                    </Button>
                )}
            </div>

            {/* Quick Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-card border border-border p-4 rounded-xl shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Cliente / Destino</p>
                    <p className="font-bold text-lg line-clamp-1" title={prestamo.cliente}>{prestamo.cliente}</p>
                </div>
                <div className="bg-card border border-border p-4 rounded-xl shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Asesor Responsable</p>
                    <p className="font-bold text-lg line-clamp-1">{prestamo.asesor_nombre}</p>
                </div>
                <div className="bg-card border border-border p-4 rounded-xl shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Fecha Salida</p>
                    <p className="font-bold text-lg text-blue-600 dark:text-blue-400">{dayjs(prestamo.fecha_prestamo).format('DD MMM YYYY')}</p>
                </div>
                <div className="bg-card border border-border p-4 rounded-xl shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Retorno Esperado</p>
                    <p className="font-bold text-lg text-amber-600 dark:text-amber-400">{prestamo.fecha_retorno_prevista ? dayjs(prestamo.fecha_retorno_prevista).format('DD MMM YYYY') : 'Abierto'}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Left Col: Kit Info & Items */}
                <div className="lg:col-span-2 space-y-6">

                    {/* Kit Box */}
                    <div className="bg-card border border-border rounded-xl p-6 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full -z-10" />
                        <h3 className="font-semibold text-lg flex items-center gap-2 mb-4 text-primary">
                            <ClipboardList className="w-5 h-5" /> Información del Kit Principal
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Clave del Kit</p>
                                <p className="font-mono text-base bg-muted/50 inline-block px-2 py-1 rounded mt-1">{prestamo.padre_clave}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Descripción</p>
                                <p className="text-sm mt-1">{prestamo.padre_desc || 'Sin descripción'}</p>
                            </div>
                            {prestamo.observaciones && (
                                <div className="col-span-2 mt-2 bg-amber-500/10 border border-amber-500/20 p-3 rounded-lg text-sm text-amber-800 dark:text-amber-200">
                                    <span className="font-bold block mb-1">Observaciones de salida:</span>
                                    {prestamo.observaciones}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Items List */}
                    <div className="space-y-4">
                        <h3 className="text-lg font-bold flex items-center gap-2 mt-8">
                            Artículos incluidos ({prestamo.items?.length || 0})
                        </h3>

                        {prestamo.items?.map((item: any) => (
                            <div key={item.id} className="bg-card border border-border rounded-xl p-5 shadow-sm flex flex-col sm:flex-row gap-6 hover:border-primary/30 transition-colors group">

                                {/* Photo Thumbnail */}
                                <div className="shrink-0 w-full sm:w-32 h-32 bg-muted rounded-lg border border-border overflow-hidden flex items-center justify-center relative">
                                    {item.fotografia ? (
                                        <img src={`http://localhost:3001${item.fotografia}`} alt="Evidencia" className="w-full h-full object-cover cursor-pointer hover:scale-110 transition-transform duration-500" onClick={() => window.open(`http://localhost:3001${item.fotografia}`, '_blank')} />
                                    ) : (
                                        <div className="text-center text-muted-foreground/50">
                                            <Eye className="w-8 h-8 mx-auto mb-1 opacity-50" />
                                            <span className="text-[10px] uppercase font-bold">Sin foto</span>
                                        </div>
                                    )}
                                </div>

                                {/* Item Data */}
                                <div className="flex-1 space-y-3">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <span className="font-mono text-sm px-2 py-0.5 bg-primary/10 text-primary rounded font-bold mr-2 uppercase">{item.hijo_clave}</span>
                                            <span className="font-medium">{item.hijo_desc || 'Artículo sin nombre'}</span>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-xs text-muted-foreground uppercase font-semibold">CANTIDAD</span>
                                            <p className="text-2xl font-black font-mono leading-none">{item.cantidad}</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 text-sm bg-accent/30 p-3 rounded-lg">
                                        <div>
                                            <span className="block text-xs text-muted-foreground font-semibold uppercase mb-0.5">Modelo</span>
                                            {item.modelo || '-'}
                                        </div>
                                        <div>
                                            <span className="block text-xs text-muted-foreground font-semibold uppercase mb-0.5">Estado Inicial / Obs</span>
                                            {item.observaciones || '-'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                </div>

                {/* Right Col: Timeline & Actions */}
                <div className="space-y-6">

                    {/* Return Action / Status Block */}
                    <div className="bg-muted/30 border border-border rounded-xl p-6 shadow-inner">
                        <h3 className="font-semibold text-lg flex items-center gap-2 mb-4">
                            Gestión de Retorno
                        </h3>

                        {isEditing ? (
                            <div className="space-y-4 animate-in fade-in slide-in-from-top-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Actualizar Estatus</label>
                                    <select
                                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary"
                                        value={estatus}
                                        onChange={(e) => setEstatus(e.target.value)}
                                    >
                                        <option value="Prestado">Prestado (En curso)</option>
                                        <option value="Retrasado">Retrasado (Alerta)</option>
                                        <option value="Retornado">Retornado (Cerrar préstamo)</option>
                                    </select>
                                </div>

                                {estatus === 'Retornado' && (
                                    <div className="space-y-2 animate-in fade-in zoom-in">
                                        <label className="text-sm font-medium text-emerald-600">Fecha de Retorno Físico</label>
                                        <input
                                            type="date"
                                            className="flex h-10 w-full rounded-md border border-emerald-500/50 bg-emerald-500/5 px-3 py-2 text-sm"
                                            value={fechaRetornoReal}
                                            onChange={(e) => setFechaRetornoReal(e.target.value)}
                                        />
                                    </div>
                                )}

                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Condiciones de Recepción / Notas</label>
                                    <textarea
                                        className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none"
                                        placeholder="Escribe si faltó material, si algo llegó dañado..."
                                        value={obsRetorno}
                                        onChange={(e) => setObsRetorno(e.target.value)}
                                    />
                                </div>

                                <div className="flex gap-2 pt-2">
                                    <Button onClick={handleUpdate} className="flex-1 shadow-md bg-emerald-600 hover:bg-emerald-700">
                                        <Save className="w-4 h-4 mr-2" /> Actualizar
                                    </Button>
                                    <Button onClick={() => setIsEditing(false)} variant="outline">
                                        Cancelar
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {isRetornado ? (
                                    <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-lg">
                                        <p className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-2 mb-2">
                                            <PackageCheck className="w-5 h-5" /> Material Retornado
                                        </p>
                                        <p className="text-sm"><strong>Fecha real:</strong> {dayjs(prestamo.fecha_retorno_real).format('DD/MM/YYYY')}</p>
                                        {prestamo.obs_retorno && (
                                            <p className="text-sm mt-3 pt-3 border-t border-emerald-500/20 text-emerald-800 dark:text-emerald-200">
                                                <strong>Notas de Check-in:</strong><br />
                                                {prestamo.obs_retorno}
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center py-6">
                                        <PackageCheck className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                                        <p className="text-sm text-muted-foreground">El equipo aún se encuentra en posesión del cliente/asesor.</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
}
