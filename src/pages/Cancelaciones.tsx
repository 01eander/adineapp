import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/UserContext";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
    Plus,
    Search,
    FileText,
    AlertCircle,
    CheckCircle2,
    XCircle,
    Clock,
    RefreshCw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

export interface SolicitudCancelacion {
    id: number;
    folio: string;
    fecha_solicitud: string;
    tipo_solicitud: "CANCELACION" | "NOTA_CREDITO" | "DEVOLUCION" | "ACLARACION";
    nombre_cliente: string;
    numero_factura?: string;
    estatus: "CAPTURADA" | "ENVIADA" | "AUTORIZADA" | "RECHAZADA" | "CANCELADA";
    solicitante_user_id: number;
    solicitante_nombre: string;
    created_at: string;
}

export default function Cancelaciones() {
    const { currentUser, isManager } = useAuth();
    const [solicitudes, setSolicitudes] = useState<SolicitudCancelacion[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await fetch(`http://localhost:3001/api/cancelaciones?user_id=${currentUser.id}&is_manager=${isManager}`);
            if (res.ok) {
                const data = await res.json();
                setSolicitudes(data);
            }
        } catch (error) {
            console.error("Error fetching cancelaciones:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentUser]); // Refetch if user role/identity changes

    const getStatusBadge = (estatus: string) => {
        switch (estatus) {
            case "CAPTURADA": return <Badge variant="outline" className="text-slate-500 border-slate-500/30">Capturada</Badge>;
            case "ENVIADA": return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20 hover:bg-blue-500/20"><Clock className="w-3 h-3 mr-1" /> En Revisión</Badge>;
            case "AUTORIZADA": return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20"><CheckCircle2 className="w-3 h-3 mr-1" /> Autorizada</Badge>;
            case "RECHAZADA": return <Badge className="bg-rose-500/10 text-rose-500 border-rose-500/20 hover:bg-rose-500/20"><XCircle className="w-3 h-3 mr-1" /> Rechazada</Badge>;
            case "CANCELADA": return <Badge variant="secondary"><AlertCircle className="w-3 h-3 mr-1" /> Cancelada</Badge>;
            default: return <Badge>{estatus}</Badge>;
        }
    };

    const getTypeColor = (tipo: string) => {
        switch (tipo) {
            case "CANCELACION": return "text-rose-500";
            case "NOTA_CREDITO": return "text-orange-500";
            case "DEVOLUCION": return "text-purple-500";
            case "ACLARACION": return "text-blue-500";
            default: return "text-foreground";
        }
    };

    const filtered = solicitudes.filter(s =>
        s.folio?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.nombre_cliente?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Registro de Autorizaciones</h2>
                    <p className="text-muted-foreground mt-2">
                        {isManager
                            ? "Centro de Mando de Cancelaciones, Notas de Crédito, Devoluciones y Aclaraciones."
                            : "Gestiona y visualiza el estatus de tus solicitudes enviadas a Gerencia."}
                    </p>
                </div>
                <div className="flex gap-3">
                    <Button variant="outline" onClick={fetchData} disabled={loading}>
                        <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                        {loading ? 'Cargando' : 'Actualizar'}
                    </Button>
                    <Link to="/cancelaciones/nueva">
                        <Button className="flex items-center gap-2">
                            <Plus className="w-4 h-4" />
                            Nueva Solicitud
                        </Button>
                    </Link>
                </div>
            </div>

            <div className="bg-card border border-border rounded-lg shadow-sm">
                <div className="p-4 border-b border-border bg-muted/30">
                    <div className="relative max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                            placeholder="Buscar por folio o cliente..."
                            className="pl-9 bg-background"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                            <tr>
                                <th className="px-5 py-4 font-semibold">ID</th>
                                <th className="px-5 py-4 font-semibold">Folio</th>
                                <th className="px-5 py-4 font-semibold">Fecha</th>
                                <th className="px-5 py-4 font-semibold">Tipo</th>
                                <th className="px-5 py-4 font-semibold">Cliente</th>
                                <th className="px-5 py-4 font-semibold">Factura</th>
                                <th className="px-5 py-4 font-semibold">Estatus</th>
                                <th className="px-5 py-4 font-semibold text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading ? (
                                <tr><td colSpan={8} className="px-5 py-8 text-center text-muted-foreground">Cargando registros...</td></tr>
                            ) : filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-5 py-12 text-center text-muted-foreground">
                                        <FileText className="w-10 h-10 mx-auto mb-3 opacity-20" />
                                        <p>No se encontraron solicitudes.</p>
                                    </td>
                                </tr>
                            ) : (
                                filtered.map(item => (
                                    <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-5 py-4 font-medium text-muted-foreground">{item.id}</td>
                                        <td className="px-5 py-4 font-mono font-medium">{item.folio}</td>
                                        <td className="px-5 py-4 text-muted-foreground whitespace-nowrap">
                                            {item.fecha_solicitud ? format(new Date(item.fecha_solicitud), "yyyy-MM-dd", { locale: es }) : '-'}
                                        </td>
                                        <td className={`px-5 py-4 font-semibold text-xs whitespace-nowrap ${getTypeColor(item.tipo_solicitud)}`}>
                                            {item.tipo_solicitud.replace("_", " ")}
                                        </td>
                                        <td className="px-5 py-4 max-w-[200px] truncate" title={item.nombre_cliente}>
                                            {item.nombre_cliente || <span className="text-muted-foreground italic">N/A</span>}
                                        </td>
                                        <td className="px-5 py-4 font-mono text-muted-foreground">
                                            {item.numero_factura || ''}
                                        </td>
                                        <td className="px-5 py-4">
                                            {getStatusBadge(item.estatus)}
                                        </td>
                                        <td className="px-5 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Link to={`/cancelaciones/${item.id}`}>
                                                    <Button variant="outline" size="sm" className="h-8 px-2 text-xs border-blue-200 dark:border-blue-900 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/50 bg-transparent">
                                                        Ver
                                                    </Button>
                                                </Link>
                                                <Button variant="outline" size="sm" className="h-8 px-2 text-xs bg-transparent">
                                                    Imprimir
                                                </Button>
                                                <Button variant="outline" size="sm" className="h-8 px-2 text-xs bg-transparent">
                                                    Estatus
                                                </Button>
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
