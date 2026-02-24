import { useState } from "react";
import { useAuth } from "@/contexts/UserContext";
import { Save, PlusCircle, Trash2, Camera, User, FileText, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const prestamoSchema = z.object({
    cliente: z.string().min(3, "El nombre del cliente es requerido"),
    asesor_id: z.string().min(1, "El asesor es requerido"),
    asesor_nombre: z.string().min(1, "El asesor es requerido"),
    fecha_prestamo: z.string().min(1, "Fecha requerida"),
    fecha_retorno_prevista: z.string().optional(),
    padre_clave: z.string().min(1, "Clave del Kit es requerida"),
    padre_desc: z.string().optional(),
    observaciones: z.string().optional(),
    items: z.array(z.object({
        hijo_clave: z.string().min(1, "Clave de artículo requerida"),
        hijo_desc: z.string().optional(),
        modelo: z.string().optional(),
        cantidad: z.number().min(0.1, "Mínimo 0.1"),
        observaciones: z.string().optional()
    })).min(1, "Debe agregar al menos un artículo para prestar")
});

type PrestamoFormValues = z.infer<typeof prestamoSchema>;

export default function PrestamoMaterialForm() {
    const { currentUser, isManager } = useAuth();
    const navigate = useNavigate();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [files, setFiles] = useState<{ [key: number]: File | null }>({});

    // Si no es un rol permitido para crear, bloqueamos.
    if (!isManager && currentUser.rol !== 'asesor') {
        return (
            <div className="p-12 text-center text-rose-500 font-bold">
                Acceso denegado.
            </div>
        );
    }

    const { register, control, handleSubmit, formState: { errors }, setValue } = useForm<PrestamoFormValues>({
        resolver: zodResolver(prestamoSchema),
        defaultValues: {
            fecha_prestamo: new Date().toISOString().split('T')[0],
            items: [{ cantidad: 1 }]
        }
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: "items"
    });

    const handleFileChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFiles(prev => ({ ...prev, [index]: e.target.files![0] }));
        }
    };

    const onSubmit = async (data: PrestamoFormValues) => {
        setIsSubmitting(true);
        try {
            const formData = new FormData();

            // Adjuntar datos basicos al root del form
            formData.append("user_rol", currentUser.rol);
            formData.append("creado_por", currentUser.nombre);
            formData.append("cliente", data.cliente);
            formData.append("asesor_id", data.asesor_id);
            formData.append("asesor_nombre", data.asesor_nombre);
            formData.append("fecha_prestamo", data.fecha_prestamo);
            if (data.fecha_retorno_prevista) formData.append("fecha_retorno_prevista", data.fecha_retorno_prevista);
            formData.append("padre_clave", data.padre_clave);
            if (data.padre_desc) formData.append("padre_desc", data.padre_desc);
            if (data.observaciones) formData.append("observaciones", data.observaciones);

            // Enviar items como string JSON array
            formData.append("items", JSON.stringify(data.items));

            // Adjuntar archivos usando la llave "foto_INDEX"
            Object.keys(files).forEach((keyStr) => {
                const index = parseInt(keyStr);
                const file = files[index];
                if (file) {
                    formData.append(`foto_${index}`, file);
                }
            });

            const res = await fetch("http://localhost:3001/api/prestamos", {
                method: "POST",
                body: formData
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || "Ocurrió un error al guardar.");
            }

            alert("Préstamo registrado exitosamente.");
            navigate("/herramientas/prestamo-material");

        } catch (error: any) {
            alert(error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Auto-fill asesor for layout demo
    const autollenarAsesor = () => {
        setValue("asesor_id", String(currentUser.id));
        setValue("asesor_nombre", currentUser.nombre);
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6 pb-20">
            <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" onClick={() => navigate("/herramientas/prestamo-material")}>
                    <ArrowLeft className="w-5 h-5" />
                </Button>
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Nuevo Préstamo de Material</h2>
                    <p className="text-sm text-muted-foreground">Llena los datos del kit y fotografía las piezas a prestar.</p>
                </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">

                {/* Cabecera del Préstamo */}
                <div className="bg-card border border-border shadow-sm rounded-xl p-6">
                    <h3 className="font-semibold text-lg border-b border-border pb-3 mb-4 flex items-center gap-2">
                        <FileText className="w-5 h-5 text-primary" /> Datos Generales
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Cliente/Empresa Receptor</label>
                            <input {...register("cliente")} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" placeholder="Ej. Industria Metálica SA de CV" />
                            {errors.cliente && <p className="text-rose-500 text-xs">{errors.cliente.message}</p>}
                        </div>

                        <div className="space-y-2 relative">
                            <label className="text-sm font-medium">Asesor Responsable Interno</label>
                            <div className="flex gap-2">
                                <input {...register("asesor_nombre")} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" placeholder="Nombre del asesor" readOnly={currentUser.rol === 'asesor'} />
                                <Button type="button" variant="outline" onClick={autollenarAsesor} className="shrink-0" title="Soy yo">
                                    <User className="w-4 h-4" />
                                </Button>
                            </div>
                            <input type="hidden" {...register("asesor_id")} />
                            {errors.asesor_id && <p className="text-rose-500 text-xs">Asigne un responsable</p>}
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Fecha de Salida</label>
                            <input type="date" {...register("fecha_prestamo")} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" />
                            {errors.fecha_prestamo && <p className="text-rose-500 text-xs">{errors.fecha_prestamo.message}</p>}
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-muted-foreground">Fecha Prevista de Retorno (Opcional)</label>
                            <input type="date" {...register("fecha_retorno_prevista")} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Clave del Kit / Contenedor</label>
                            <input {...register("padre_clave")} className="flex h-10 w-full rounded-md border border-input bg-foreground/5 font-mono px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" placeholder="Ej. KIT-DEMO-01" />
                            {errors.padre_clave && <p className="text-rose-500 text-xs">{errors.padre_clave.message}</p>}
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-muted-foreground">Descripción del Kit (Opcional)</label>
                            <input {...register("padre_desc")} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" placeholder="Ej. Maleta demo herramientas manuales" />
                        </div>

                        <div className="col-span-1 md:col-span-2 space-y-2">
                            <label className="text-sm font-medium text-muted-foreground">Observaciones de Salida (Opcional)</label>
                            <textarea {...register("observaciones")} className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" placeholder="Motivo del préstamo, autorizaciones especiales..." />
                        </div>
                    </div>
                </div>

                {/* Items Dinamicos */}
                <div className="bg-card border border-border shadow-sm rounded-xl p-6">
                    <div className="flex justify-between items-center border-b border-border pb-3 mb-4">
                        <h3 className="font-semibold text-lg flex items-center gap-2">
                            <PlusCircle className="w-5 h-5 text-primary" /> Inventario de Artículos (Hijos)
                        </h3>
                        <Button type="button" variant="outline" size="sm" onClick={() => append({ cantidad: 1, hijo_clave: "" })}>
                            <PlusCircle className="w-4 h-4 mr-2" /> Agregar Artículo
                        </Button>
                    </div>

                    {errors.items?.root && <p className="text-rose-500 text-sm mb-4 bg-rose-500/10 p-2 rounded">{errors.items.root.message}</p>}

                    <div className="space-y-6">
                        {fields.map((field, index) => (
                            <div key={field.id} className="relative grid grid-cols-1 md:grid-cols-12 gap-4 p-4 rounded-xl bg-accent/30 border border-border group">
                                <Button
                                    type="button"
                                    variant="destructive"
                                    size="icon"
                                    className="absolute -top-3 -right-3 h-7 w-7 rounded-full opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-md"
                                    onClick={() => remove(index)}
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </Button>

                                <div className="md:col-span-3 space-y-1.5">
                                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Clave Ítem *</label>
                                    <input {...register(`items.${index}.hijo_clave`)} className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm font-mono uppercase" placeholder="ART-00X" />
                                    {errors.items?.[index]?.hijo_clave && <p className="text-rose-500 text-[10px]">{errors.items[index]?.hijo_clave?.message}</p>}
                                </div>
                                <div className="md:col-span-4 space-y-1.5">
                                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Descripción Ítem</label>
                                    <input {...register(`items.${index}.hijo_desc`)} className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm" placeholder="Ej. Taladro Percutor 20V" />
                                </div>
                                <div className="md:col-span-2 space-y-1.5">
                                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Modelo</label>
                                    <input {...register(`items.${index}.modelo`)} className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm" placeholder="Opcional" />
                                </div>
                                <div className="md:col-span-1 space-y-1.5">
                                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Cant*</label>
                                    <input type="number" step="0.1" {...register(`items.${index}.cantidad`, { valueAsNumber: true })} className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm font-mono text-center" />
                                </div>

                                <div className="md:col-span-2 space-y-1.5 flex flex-col justify-end">
                                    <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1 block">Foto (Opcional)</label>
                                    <div className="relative overflow-hidden inline-block w-full">
                                        <Button type="button" variant={files[index] ? "default" : "secondary"} className="w-full h-9 text-xs px-2 truncate pointer-events-none">
                                            <Camera className="w-3.5 h-3.5 mr-1.5" />
                                            {files[index] ? files[index]?.name : '📸 Evidencia'}
                                        </Button>
                                        <input
                                            type="file"
                                            accept="image/*,application/pdf"
                                            className="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer"
                                            onChange={(e) => handleFileChange(index, e)}
                                            title="Sube una foto del artículo"
                                        />
                                    </div>
                                </div>

                                <div className="col-span-1 md:col-span-12">
                                    <input {...register(`items.${index}.observaciones`)} className="flex h-8 w-full rounded-md border border-transparent bg-background/50 px-3 py-1 text-xs text-muted-foreground placeholder:text-muted-foreground/50 hover:border-border hover:bg-background transition-all" placeholder="Observaciones físicas: Ej. Tiene un raspón en la esquina inferior izquierda..." />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex justify-end gap-4 pt-4 border-t border-border">
                    <Button type="button" variant="outline" size="lg" onClick={() => navigate("/herramientas/prestamo-material")}>
                        Cancelar
                    </Button>
                    <Button type="submit" size="lg" disabled={isSubmitting} className="min-w-[200px] shadow-md font-bold text-base">
                        {isSubmitting ? 'Registrando salida...' : (
                            <>
                                <Save className="w-5 h-5 mr-2" /> Firmar e Imprimir
                            </>
                        )}
                    </Button>
                </div>
            </form>
        </div>
    );
}
