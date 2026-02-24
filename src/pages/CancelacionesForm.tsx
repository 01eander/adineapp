import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ArrowLeft } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/UserContext";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

// JSON Causas definitions
const CAUSAS_COMUNES = [
    "Error de Captura",
    "Cambio de Razón Social",
    "Producto Dañado o Defectuoso",
    "Cancelación por parte del Cliente",
    "Duplicidad de Documento",
    "Reestructuración de Precio",
    "Retraso en Tiempos de Entrega"
];

const TIPOS_SOLICITUD = ["CANCELACION", "NOTA_CREDITO", "DEVOLUCION", "ACLARACION"] as const;
const SISTEMAS = ["INTRA", "INTER", "INTRA_E_INTER"] as const;
const DEVOLUCION_TIPOS = ["TOTAL", "PARCIAL"] as const;

const formSchema = z.object({
    fecha_solicitud: z.string().min(1, "Requerido"),
    tipo_solicitud: z.enum(TIPOS_SOLICITUD),
    sistema: z.enum(SISTEMAS),
    numero_factura: z.string().optional(),
    pedido: z.string().optional(),
    cotizacion: z.string().optional(),
    nombre_cliente: z.string().min(3, "El nombre del cliente es requerido"),
    devolucion_tipo: z.enum(DEVOLUCION_TIPOS).optional(),
    cargo_cliente: z.boolean().optional(),
    cargo_asesor: z.boolean().optional(),
    causas_json: z.array(z.string()).min(1, "Debes seleccionar o escribir al menos un motivo"),
    causa_otro: z.string().optional(),
    obs_asesor: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function CancelacionesForm() {
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            fecha_solicitud: new Date().toISOString().split("T")[0],
            tipo_solicitud: "CANCELACION",
            sistema: "INTRA",
            numero_factura: "",
            pedido: "",
            cotizacion: "",
            nombre_cliente: "",
            devolucion_tipo: "TOTAL",
            cargo_cliente: false,
            cargo_asesor: false,
            causas_json: [],
            causa_otro: "",
            obs_asesor: "",
        },
    });

    const isDevolucionType = form.watch("tipo_solicitud") === "DEVOLUCION";

    const onSubmit = async (values: z.infer<typeof formSchema>) => {
        setIsSubmitting(true);
        setErrorMsg("");

        try {
            const payload = {
                ...values,
                solicitante_user_id: currentUser.id,
                // Si no es devolución, forzar null en devolución_tipo para no ensuciar BD
                devolucion_tipo: isDevolucionType ? values.devolucion_tipo : null
            };

            const res = await fetch("http://localhost:3001/api/cancelaciones", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || "Error al generar la solicitud");
            }

            const resultData = await res.json();
            // Inmediatamente llevarlo al detail para que la firme
            navigate(`/cancelaciones/${resultData.id}`);

        } catch (error: any) {
            console.error("Submission Error:", error);
            setErrorMsg(error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
                <Link to="/cancelaciones">
                    <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground">
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                </Link>
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Nueva Solicitud</h2>
                    <p className="text-muted-foreground mt-1">Completa los datos para generar el folio y pasar a firmas.</p>
                </div>
            </div>

            {errorMsg && (
                <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-md text-destructive text-sm font-medium">
                    {errorMsg}
                </div>
            )}

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <Card>
                        <CardHeader className="bg-muted/30 border-b border-border mb-4">
                            <CardTitle>Información General</CardTitle>
                            <CardDescription>Datos básicos del documento y responsables.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <FormField
                                control={form.control}
                                name="tipo_solicitud"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Tipo de Solicitud*</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Seleccione el tipo" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="CANCELACION">Cancelación de Factura</SelectItem>
                                                <SelectItem value="NOTA_CREDITO">Nota de Crédito</SelectItem>
                                                <SelectItem value="DEVOLUCION">Devolución de Mercancía</SelectItem>
                                                <SelectItem value="ACLARACION">Aclaración y Ajuste</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="sistema"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Afecta Sistema*</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Seleccione sistema" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="INTRA">INTRA</SelectItem>
                                                <SelectItem value="INTER">INTER</SelectItem>
                                                <SelectItem value="INTRA_E_INTER">Ambos / INTRA E INTER</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            {isDevolucionType && (
                                <FormField
                                    control={form.control}
                                    name="devolucion_tipo"
                                    render={({ field }) => (
                                        <FormItem className="col-span-1 md:col-span-2 bg-purple-500/10 p-4 border border-purple-500/20 rounded-md dark:bg-purple-900/20">
                                            <FormLabel className="text-purple-600 dark:text-purple-400">Tipo de Devolución*</FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <FormControl>
                                                    <SelectTrigger className="border-purple-500/30">
                                                        <SelectValue placeholder="Total o Parcial" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="TOTAL">TOTAL</SelectItem>
                                                    <SelectItem value="PARCIAL">PARCIAL</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            )}

                            <FormField
                                control={form.control}
                                name="nombre_cliente"
                                render={({ field }) => (
                                    <FormItem className="col-span-1 md:col-span-2">
                                        <FormLabel>Nombre o Razón Social del Cliente*</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Escribe el nombre del cliente afectado..." {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="numero_factura"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Folio de Factura (Opcional)</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Ej. A-1234..." {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="pedido"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Pedido N° (Opcional)</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Ej. PD-9988..." {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="bg-muted/30 border-b border-border mb-4">
                            <CardTitle>Causas y Motivos</CardTitle>
                            <CardDescription>Indique los motivos exactos que originan esta solicitud. Seleccione tantas como apliquen.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">

                            <FormField
                                control={form.control}
                                name="causas_json"
                                render={() => (
                                    <FormItem>
                                        <div className="mb-4">
                                            <FormLabel className="text-base">Motivos Comunes</FormLabel>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            {CAUSAS_COMUNES.map((item) => (
                                                <FormField
                                                    key={item}
                                                    control={form.control}
                                                    name="causas_json"
                                                    render={({ field }) => {
                                                        return (
                                                            <FormItem
                                                                key={item}
                                                                className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-3 shadow-sm hover:bg-muted/20 transition-colors"
                                                            >
                                                                <FormControl>
                                                                    <Checkbox
                                                                        checked={field.value?.includes(item)}
                                                                        onCheckedChange={(checked) => {
                                                                            return checked
                                                                                ? field.onChange([...field.value, item])
                                                                                : field.onChange(
                                                                                    field.value?.filter(
                                                                                        (value) => value !== item
                                                                                    )
                                                                                )
                                                                        }}
                                                                    />
                                                                </FormControl>
                                                                <FormLabel className="font-normal cursor-pointer text-sm w-full">
                                                                    {item}
                                                                </FormLabel>
                                                            </FormItem>
                                                        )
                                                    }}
                                                />
                                            ))}
                                        </div>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="causa_otro"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Otro Motivo Especifico (Si no está en la lista)</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Describa el motivo..." {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <div className="p-4 bg-muted/40 border border-border rounded-md grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <h4 className="font-medium text-sm mb-3">Imputaciones Monetarias Administrativas</h4>
                                    <div className="flex flex-col gap-3">
                                        <FormField
                                            control={form.control}
                                            name="cargo_cliente"
                                            render={({ field }) => (
                                                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                                                    <FormControl>
                                                        <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                                    </FormControl>
                                                    <FormLabel className="text-sm">Cargo Económico al Cliente (Refacturación, Envío Ext.)</FormLabel>
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="cargo_asesor"
                                            render={({ field }) => (
                                                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                                                    <FormControl>
                                                        <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                                    </FormControl>
                                                    <FormLabel className="text-sm text-rose-500 font-medium">Cargo al Asesor de Ventas (Penalización por Error)</FormLabel>
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </div>
                            </div>

                            <FormField
                                control={form.control}
                                name="obs_asesor"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Observaciones Detalladas / Texto Libre</FormLabel>
                                        <FormControl>
                                            <Textarea
                                                className="min-h-[120px] resize-y"
                                                placeholder="Explica en detalle todo el contexto de por qué surge este problema..."
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                        </CardContent>
                    </Card>

                    <div className="flex justify-end gap-4 pb-12">
                        <Link to="/cancelaciones">
                            <Button type="button" variant="outline" disabled={isSubmitting}>Cancelar</Button>
                        </Link>
                        <Button type="submit" disabled={isSubmitting} className="min-w-[150px]">
                            {isSubmitting ? (
                                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</>
                            ) : (
                                "Guardar y Continuar a Firma"
                            )}
                        </Button>
                    </div>

                </form>
            </Form>
        </div>
    );
}
