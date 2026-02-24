import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "@/contexts/UserContext";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
    ArrowLeft,
    FileText,
    User,
    CheckCircle2,
    XCircle,
    Loader2
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { SignaturePad } from "@/components/ui/SignaturePad";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

export default function CancelacionDetail() {
    const { id } = useParams();
    const { currentUser, isManager } = useAuth();

    const [solicitud, setSolicitud] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    // UI States para firma
    const [showPad, setShowPad] = useState<"solicitante" | "autorizador" | null>(null);
    const [autorizadorDecision, setAutorizadorDecision] = useState<"AUTORIZADA" | "RECHAZADA" | null>(null);
    const [obsAutorizador, setObsAutorizador] = useState("");

    const fetchDetail = async () => {
        setLoading(true);
        try {
            const res = await fetch(`http://localhost:3001/api/cancelaciones/${id}`);
            if (res.ok) {
                const data = await res.json();
                setSolicitud(data);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDetail();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const handleSignSolicitante = async (base64Image: string) => {
        try {
            const res = await fetch(`http://localhost:3001/api/cancelaciones/${id}/firmar-solicitante`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ firmaBase64: base64Image })
            });

            if (res.ok) {
                setShowPad(null);
                fetchDetail();
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleSignAutorizador = async (base64Image: string) => {
        try {
            const res = await fetch(`http://localhost:3001/api/cancelaciones/${id}/firmar-autorizacion`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    firmaBase64: base64Image,
                    estatus_final: autorizadorDecision,
                    obs_autorizador: obsAutorizador,
                    autorizador_id: currentUser.id,
                    autorizador_nombre: currentUser.nombre,
                    autorizador_email: currentUser.email,
                    autorizador_rol: currentUser.rol
                })
            });

            if (res.ok) {
                setShowPad(null);
                fetchDetail();
            }
        } catch (error) {
            console.error(error);
        }
    };

    if (loading) {
        return <div className="flex h-[400px] items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground /" /></div>;
    }

    if (!solicitud) {
        return <div className="p-8 text-center text-muted-foreground">Solicitud no encontrada.</div>;
    }

    const jsonCausas = solicitud.causas_json ? JSON.parse(solicitud.causas_json) : [];

    const getStatusBadge = (estatus: string) => {
        switch (estatus) {
            case "CAPTURADA": return <Badge variant="outline" className="text-slate-500 text-base">Falta Firma del Empleado</Badge>;
            case "ENVIADA": return <Badge className="bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 text-base">Esperando Revisión de Gerencia</Badge>;
            case "AUTORIZADA": return <Badge className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 text-base">Solicitud Aprobada y Autorizada</Badge>;
            case "RECHAZADA": return <Badge className="bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 text-base">Solicitud Rechazada</Badge>;
            case "CANCELADA": return <Badge variant="secondary" className="text-base">Módulo Cancelado</Badge>;
            default: return <Badge className="text-base">{estatus}</Badge>;
        }
    };

    const isSolicitanteAndCapturada = solicitud.estatus === "CAPTURADA" && (!isManager || solicitud.solicitante_user_id === currentUser.id);
    const isManagerAndEnviada = isManager && solicitud.estatus === "ENVIADA";

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row justify-between gap-4 sm:items-center">
                <div className="flex items-center gap-4">
                    <Link to="/cancelaciones">
                        <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground">
                            <ArrowLeft className="w-5 h-5" />
                        </Button>
                    </Link>
                    <div>
                        <div className="flex items-center gap-3">
                            <h2 className="text-3xl font-bold tracking-tight">{solicitud.folio}</h2>
                            {getStatusBadge(solicitud.estatus)}
                        </div>
                        <p className="text-muted-foreground mt-1">
                            {solicitud.tipo_solicitud.replace("_", " ")} - Creada el {format(new Date(solicitud.created_at), "dd 'de' MMMM, yyyy HH:mm", { locale: es })}
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Visualizador Izquierdo: Datos de la Solicitud */}
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader className="bg-muted/30 border-b border-border">
                            <CardTitle className="flex items-center gap-2">
                                <FileText className="w-5 h-5 text-primary" />
                                Datos del Documento Original
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6 grid grid-cols-2 gap-y-4 gap-x-6">
                            <div>
                                <p className="text-sm text-muted-foreground mb-1">Nombre / Razón Social del Cliente</p>
                                <p className="font-medium text-lg">{solicitud.nombre_cliente}</p>
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground mb-1">Impacta al Sistema</p>
                                <p className="font-medium text-lg">{solicitud.sistema}</p>
                            </div>

                            {solicitud.numero_factura && (
                                <div>
                                    <p className="text-sm text-muted-foreground mb-1">Factura Involucrada</p>
                                    <p className="font-medium">{solicitud.numero_factura}</p>
                                </div>
                            )}
                            {solicitud.pedido && (
                                <div>
                                    <p className="text-sm text-muted-foreground mb-1">Pedido Implicado</p>
                                    <p className="font-medium">{solicitud.pedido}</p>
                                </div>
                            )}
                            {solicitud.cotizacion && (
                                <div>
                                    <p className="text-sm text-muted-foreground mb-1">Cotización Raíz</p>
                                    <p className="font-medium">{solicitud.cotizacion}</p>
                                </div>
                            )}
                            {solicitud.devolucion_tipo && (
                                <div>
                                    <p className="text-sm text-purple-500 mb-1 font-medium">Tipo de Devolución Fija</p>
                                    <Badge variant="outline" className="text-purple-600 border-purple-200 bg-purple-50">
                                        {solicitud.devolucion_tipo}
                                    </Badge>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="bg-muted/30 border-b border-border">
                            <CardTitle className="flex items-center gap-2">
                                <AlertCircle className="w-5 h-5 text-destructive" />
                                Justificación y Causas
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-6">
                            <div>
                                <h4 className="font-medium mb-3">Motivos Seleccionados:</h4>
                                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                                    {jsonCausas.map((c: string, idx: number) => (
                                        <li key={idx}>{c}</li>
                                    ))}
                                    {solicitud.causa_otro && <li>{solicitud.causa_otro}</li>}
                                </ul>
                            </div>

                            <div className="flex gap-4">
                                {!!solicitud.cargo_cliente && <Badge variant="outline" className="border-orange-500 text-orange-600">Aplica Cargo al Cliente</Badge>}
                                {!!solicitud.cargo_asesor && <Badge variant="outline" className="border-rose-500 text-rose-600 bg-rose-50">Penalización Asesor de Ventas</Badge>}
                            </div>

                            {solicitud.obs_asesor && (
                                <div className="bg-muted/50 p-4 rounded-md text-sm italic border-l-4 border-l-primary/40">
                                    "{solicitud.obs_asesor}"
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Columna Derecha: Firmas y Validaciones */}
                <div className="space-y-6">
                    {/* Tarjeta del Solicitante */}
                    <Card className="border-primary/20 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-16 h-16 bg-primary/5 rounded-bl-[100px] -z-10" />
                        <CardHeader className="pb-3 border-b border-border/50">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <User className="w-4 h-4 text-primary" />
                                Firma del Asesor
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-4">
                            <div>
                                <p className="text-sm font-medium">{solicitud.solicitante_nombre}</p>
                                <p className="text-xs text-muted-foreground">Generador del Ticket</p>
                            </div>

                            {solicitud.solicitante_firma_path ? (
                                <div className="mt-4 p-4 border border-emerald-500/20 bg-emerald-500/5 rounded-lg text-center space-y-2">
                                    <p className="text-sm text-emerald-600 font-medium flex items-center justify-center gap-1">
                                        <CheckCircle2 className="w-4 h-4" /> Firmado Electrónicamente
                                    </p>
                                    <div className="h-24 bg-white rounded flex items-center justify-center p-2 border border-slate-200">
                                        <img src={`http://localhost:3001${solicitud.solicitante_firma_path}`} alt="Firma Asesor" className="h-full object-contain mix-blend-multiply" />
                                    </div>
                                    <p className="text-[10px] text-muted-foreground font-mono">
                                        {format(new Date(solicitud.solicitante_firma_at), "dd/MM/yyyy HH:mm:ss", { locale: es })}
                                    </p>
                                </div>
                            ) : (
                                <div className="mt-4">
                                    {isSolicitanteAndCapturada ? (
                                        showPad === "solicitante" ? (
                                            <div className="space-y-3">
                                                <SignaturePad
                                                    onSave={handleSignSolicitante}
                                                    onCancel={() => setShowPad(null)}
                                                />
                                            </div>
                                        ) : (
                                            <Button className="w-full gap-2" onClick={() => setShowPad("solicitante")}>
                                                Firmar Solicitud
                                            </Button>
                                        )
                                    ) : (
                                        <div className="p-3 bg-muted rounded-md text-xs text-center text-muted-foreground border border-dashed">
                                            A la espera de firma del Empleado Remitente.
                                        </div>
                                    )}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Tarjeta del Autorizador (Solo se activa si está ENVIADA o posterior) */}
                    {(solicitud.estatus !== "CAPTURADA" || solicitud.autorizador_firma_path) && (
                        <Card className="border-amber-500/20 shadow-sm relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-16 h-16 bg-amber-500/5 rounded-bl-[100px] -z-10" />
                            <CardHeader className="pb-3 border-b border-border/50">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <User className="w-4 h-4 text-amber-500" />
                                    Visto Bueno Gerencial
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="pt-4 space-y-4">

                                {solicitud.autorizador_firma_path ? (
                                    <div className="mt-4 p-4 border border-muted bg-card rounded-lg space-y-3 shadow-inner">

                                        <div className="flex items-center gap-2">
                                            {solicitud.estatus === "AUTORIZADA" ?
                                                <Badge className="bg-emerald-500 text-white"><CheckCircle2 className="w-3 h-3 mr-1" /> Aprobado</Badge> :
                                                <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" /> Rechazado</Badge>
                                            }
                                        </div>

                                        <div className="text-sm bg-muted p-2 rounded">
                                            <span className="font-semibold">{solicitud.autorizador_nombre_snapshot}</span>
                                            <span className="text-muted-foreground block text-xs">{solicitud.autorizador_rol_snapshot}</span>
                                        </div>

                                        {solicitud.obs_autorizador && (
                                            <div className="bg-amber-50 dark:bg-amber-950/20 p-3 rounded-md text-xs italic border-l-2 border-amber-400">
                                                "{solicitud.obs_autorizador}"
                                            </div>
                                        )}

                                        <div className="h-20 bg-white rounded flex items-center justify-center p-2 border border-slate-200">
                                            <img src={`http://localhost:3001${solicitud.autorizador_firma_path}`} alt="Firma Gerencia" className="h-full object-contain mix-blend-multiply" />
                                        </div>
                                        <div className="flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                                            <span>{format(new Date(solicitud.autorizador_firma_at), "dd/MM/yyyy HH:mm:ss", { locale: es })}</span>
                                            <span title="Hash de Seguridad">🔒 Secure</span>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="mt-4">
                                        {isManagerAndEnviada ? (
                                            showPad === "autorizador" ? (
                                                <div className="space-y-4 animate-in fade-in slide-in-from-top-4">
                                                    <div>
                                                        <label className="text-xs font-semibold mb-1 block text-muted-foreground">Observaciones / Motivo de Decisión</label>
                                                        <Textarea
                                                            placeholder="Deje un comentario sobre la autorización o rechazo..."
                                                            className="min-h-[80px] text-sm"
                                                            value={obsAutorizador}
                                                            onChange={(e) => setObsAutorizador(e.target.value)}
                                                        />
                                                    </div>

                                                    <div className="flex gap-2 mb-2">
                                                        <Button
                                                            type="button"
                                                            className={`flex-1 ${autorizadorDecision === "AUTORIZADA" ? "bg-emerald-600 hover:bg-emerald-700 ring-2 ring-emerald-300 ring-offset-1" : "bg-emerald-100 hover:bg-emerald-200 text-emerald-800"}`}
                                                            onClick={() => setAutorizadorDecision("AUTORIZADA")}
                                                        >
                                                            Aprobar
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            className={`flex-1 ${autorizadorDecision === "RECHAZADA" ? "bg-rose-600 hover:bg-rose-700 ring-2 ring-rose-300 ring-offset-1" : "bg-rose-100 hover:bg-rose-200 text-rose-800"}`}
                                                            onClick={() => setAutorizadorDecision("RECHAZADA")}
                                                        >
                                                            Rechazar
                                                        </Button>
                                                    </div>

                                                    {autorizadorDecision && (
                                                        <div className="p-3 bg-muted/50 rounded-lg border border-border">
                                                            <p className="text-xs font-medium text-center mb-2">Firme para confirmar acción</p>
                                                            <SignaturePad
                                                                onSave={handleSignAutorizador}
                                                                onCancel={() => { setShowPad(null); setAutorizadorDecision(null); }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <Button className="w-full gap-2 bg-amber-500 hover:bg-amber-600 text-white" onClick={() => setShowPad("autorizador")}>
                                                    <FileText className="w-4 h-4" /> Entrar a Zona de Revisión
                                                </Button>
                                            )
                                        ) : (
                                            <div className="p-3 bg-muted rounded-md text-xs text-center text-muted-foreground border border-dashed">
                                                Pendiente de Aprobación Genrencial.
                                            </div>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}
                </div>

            </div>
        </div>
    );
}

// Simple hack to import Alert circle since I missed it atop
import { AlertCircle } from "lucide-react";
