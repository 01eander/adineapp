import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/UserContext";
import { Upload, Plus, Trash2, CheckCircle2, ChevronRight, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

// Validaciones
const baseSchema = z.object({
    rfc: z.string().min(12, "El RFC debe tener al menos 12 caracteres.").max(13),
    nombre: z.string().min(3, "Obligatorio (Nombre o Razón Social)."),
    tipo_persona: z.enum(["moral", "fisica"]),
    clasificacion: z.enum(["empresarial", "integrador", "revendedor", "corporativo"]).optional(),
    telefono: z.string().optional(),
    domicilio: z.string().min(3, "El domicilio es obligatorio."),
    colonia: z.string().optional(),
    municipio: z.string().optional(),
    estado: z.string().optional(),
    giro_empresa: z.string().optional(),
    antiguedad_anios: z.string().optional(),
    empleados: z.string().optional(),
    regimen_fiscal: z.string().optional(),
    metodo_pago: z.string().optional(),
    forma_pago: z.string().optional(),
    uso_cfdi: z.string().optional(),
});

const asesorSchema = baseSchema.extend({
    gerente_nombre: z.string().optional(),
    gerente_correo: z.string().email("Correo no válido").or(z.literal("")),
    gerente_telefono: z.string().optional(),
    contador_nombre: z.string().optional(),
    contador_correo: z.string().email("Correo no válido").or(z.literal("")),
    contador_telefono: z.string().optional(),
    cp_nombre: z.string().optional(),
    cp_correo: z.string().email("Correo no válido").or(z.literal("")),
    cp_telefono: z.string().optional(),
    dias_revision: z.string().optional(),
    dias_pago: z.string().optional(),
    correo_xml: z.string().email("Correo no válido").or(z.literal("")),
    politicas_pago: z.string().optional(),
    credito_solicitado: z.string().optional(),
    proyeccion_ventas: z.string().optional(),
    anio_proyeccion: z.string().optional(),
    asesor_ventas: z.string().optional(),
    observaciones: z.string().optional(),
    observaciones_credito: z.string().optional(),
    limite_credito: z.string().optional(),
    dias_credito: z.string().optional(),
    direcciones: z.array(z.object({
        calle: z.string().optional(),
        numero_ext: z.string().optional(),
        numero_int: z.string().optional(),
        colonia: z.string().optional(),
        municipio: z.string().optional(),
        estado: z.string().optional(),
        cp: z.string().optional()
    })).optional(),
    marcas: z.array(z.object({
        marca: z.string().optional()
    })).optional()
});

export default function RegistroClientes() {
    const { isManager } = useAuth();
    const navigate = useNavigate();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [savedId, setSavedId] = useState<string | null>(null);

    // Archivos (State manual para manejarlos separadamente)
    const [files, setFiles] = useState<Record<string, File | File[]>>({});

    const schema = isManager ? asesorSchema : baseSchema;

    const { register, control, handleSubmit, formState: { errors } } = useForm<any>({
        resolver: zodResolver(schema),
        defaultValues: {
            tipo_persona: "moral",
            direcciones: [],
            marcas: []
        }
    });

    const { fields: direccionesFields, append: appendDireccion, remove: removeDireccion } = useFieldArray({ control, name: "direcciones" });
    useFieldArray({ control, name: "marcas" });

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fieldName: string, multiple = false) => {
        if (!e.target.files?.length) return;

        let fileList = Array.from(e.target.files);
        // Validacion
        const validMsgs: string[] = [];
        fileList = fileList.filter(f => {
            if (f.size > 5 * 1024 * 1024) {
                validMsgs.push(`El archivo ${f.name} supera 5MB.`);
                return false;
            }
            if (!['application/pdf', 'image/jpeg', 'image/png'].includes(f.type)) {
                validMsgs.push(`El formato de ${f.name} no es válido.`);
                return false;
            }
            return true;
        });

        if (validMsgs.length > 0) alert(validMsgs.join('\n'));
        if (fileList.length === 0) return;

        setFiles(prev => ({
            ...prev,
            [fieldName]: multiple ? [...(prev[fieldName] as File[] || []), ...fileList] : fileList[0]
        }));
    };

    const removeFile = (fieldName: string, index?: number) => {
        setFiles(prev => {
            const next = { ...prev };
            if (index !== undefined && Array.isArray(next[fieldName])) {
                (next[fieldName] as File[]).splice(index, 1);
                if ((next[fieldName] as File[]).length === 0) delete next[fieldName];
            } else {
                delete next[fieldName];
            }
            return next;
        });
    };

    const onSubmit = async (data: any) => {
        setIsSubmitting(true);
        setSubmitError(null);
        setSubmitSuccess(null);

        try {
            const formData = new FormData();
            formData.append('is_asesor', isManager.toString());

            // Text fields
            Object.keys(data).forEach(k => {
                if (k === 'direcciones' || k === 'marcas') {
                    formData.append(k === 'direcciones' ? 'direcciones_entrega' : 'marcas', JSON.stringify(data[k]));
                } else if (data[k] !== undefined && data[k] !== null) {
                    formData.append(k, data[k]);
                }
            });

            // Files
            Object.entries(files).forEach(([key, f]) => {
                if (Array.isArray(f)) {
                    f.forEach(item => formData.append(key, item));
                } else {
                    formData.append(key, f as File);
                }
            });

            const res = await fetch('http://localhost:3001/api/clientes/registro', {
                method: 'POST',
                body: formData
            });

            const result = await res.json();
            if (!res.ok) throw new Error(result.error || 'Ocurrió un error.');

            setSubmitSuccess(result.message);
            setSavedId(result.id);
            window.scrollTo({ top: 0, behavior: 'smooth' });

        } catch (e: any) {
            setSubmitError(e.message);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDownloadZip = () => {
        if (!savedId) return;
        window.location.href = `http://localhost:3001/api/clientes/${savedId}/download-zip`;
    };

    if (submitSuccess) {
        return (
            <div className="max-w-3xl mx-auto mt-10 p-8 bg-card border border-emerald-500/20 rounded-xl shadow-lg text-center space-y-6">
                <CheckCircle2 className="w-20 h-20 text-emerald-500 mx-auto" />
                <h2 className="text-3xl font-bold tracking-tight">Registro Exitoso</h2>
                <p className="text-muted-foreground">{submitSuccess}</p>
                <div className="flex justify-center gap-4 mt-8">
                    <Button onClick={() => navigate("/")} variant="outline">Ir al Dashboard</Button>
                    {isManager && savedId && (
                        <Button onClick={handleDownloadZip} className="bg-blue-600 hover:bg-blue-700">
                            <Download className="w-4 h-4 mr-2" />
                            Descargar Expediente (ZIP)
                        </Button>
                    )}
                    <Button onClick={() => window.location.reload()}>Nuevo Registro</Button>
                </div>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="max-w-6xl mx-auto space-y-8 pb-12">
            <div>
                <h2 className="text-3xl font-bold tracking-tight">Registro de Cliente</h2>
                <p className="text-muted-foreground mt-2">
                    {isManager ? "Módulo Interno (Asesores): Permite completar el expediente íntegro de un cliente." : "Portal de Cliente Externo: Proporcione su información básica y documentación."}
                </p>
            </div>

            {submitError && (
                <div className="bg-rose-500/10 text-rose-500 border border-rose-500/20 p-4 rounded-lg font-medium">
                    {submitError}
                </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                {/* Columna Izquierda: Datos y Direcciones */}
                <div className="xl:col-span-2 space-y-8">

                    {/* Sección 1: Datos Generales */}
                    <div className="bg-card border border-border mt-2 p-6 rounded-xl shadow-sm space-y-6">
                        <div className="border-b border-border pb-3 mb-4"><h3 className="font-semibold text-lg">1. Datos Generales</h3></div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium">RFC <span className="text-rose-500">*</span></label>
                                <input {...register("rfc")} className="w-full bg-background border border-input rounded-md px-3 py-2 text-sm" placeholder="12 o 13 caracteres" />
                                {errors.rfc && <p className="text-xs text-rose-500">{errors.rfc.message?.toString()}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium">Nombre / Razón Social <span className="text-rose-500">*</span></label>
                                <input {...register("nombre")} className="w-full bg-background border border-input rounded-md px-3 py-2 text-sm" />
                                {errors.nombre && <p className="text-xs text-rose-500">{errors.nombre.message?.toString()}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium">Tipo de Persona</label>
                                <select {...register("tipo_persona")} className="w-full bg-background border border-input rounded-md px-3 py-2 text-sm">
                                    <option value="moral">Moral</option>
                                    <option value="fisica">Física</option>
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium">Domicilio Fiscal <span className="text-rose-500">*</span></label>
                                <input {...register("domicilio")} className="w-full bg-background border border-input rounded-md px-3 py-2 text-sm" />
                                {errors.domicilio && <p className="text-xs text-rose-500">{errors.domicilio.message?.toString()}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium">Teléfono Principal</label>
                                <input {...register("telefono")} className="w-full bg-background border border-input rounded-md px-3 py-2 text-sm" />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium">Régimen Fiscal</label>
                                <input {...register("regimen_fiscal")} className="w-full bg-background border border-input rounded-md px-3 py-2 text-sm" />
                            </div>
                        </div>
                    </div>

                    {/* Sección 2: Exclusivo Asesor */}
                    {isManager && (
                        <>
                            <div className="bg-card border border-border p-6 rounded-xl shadow-sm space-y-6">
                                <div className="border-b border-border pb-3 mb-4"><h3 className="font-semibold text-lg">2. Información Comercial y Financiera</h3></div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                    <div className="space-y-1.5">
                                        <label className="text-sm font-medium">Límite Crédito Solicitado</label>
                                        <input {...register("limite_credito")} className="w-full bg-background border border-input rounded-md px-3 py-2 text-sm" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-sm font-medium">Días de Crédito</label>
                                        <input {...register("dias_credito")} className="w-full bg-background border border-input rounded-md px-3 py-2 text-sm" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-sm font-medium">Asesor de Ventas</label>
                                        <input {...register("asesor_ventas")} className="w-full bg-background border border-input rounded-md px-3 py-2 text-sm" />
                                    </div>
                                    <div className="space-y-1.5 md:col-span-3">
                                        <label className="text-sm font-medium">Observaciones de Crédito</label>
                                        <textarea {...register("observaciones_credito")} className="w-full bg-background border border-input rounded-md px-3 py-2 text-sm min-h-[80px]" />
                                    </div>
                                </div>
                            </div>

                            <div className="bg-card border border-border p-6 rounded-xl shadow-sm space-y-6">
                                <div className="border-b border-border pb-3 mb-4 flex justify-between items-center">
                                    <h3 className="font-semibold text-lg">3. Direcciones de Entrega</h3>
                                    <Button type="button" variant="outline" size="sm" onClick={() => appendDireccion({ calle: "" })}>
                                        <Plus className="w-4 h-4 mr-1" /> Añadir
                                    </Button>
                                </div>
                                {direccionesFields.map((field, index) => (
                                    <div key={field.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 border border-border rounded-lg bg-muted/20 relative group">
                                        <div className="md:col-span-5"><input {...register(`direcciones.${index}.calle` as const)} placeholder="Calle" className="w-full bg-background border border-input rounded-md px-3 py-1.5 text-sm" /></div>
                                        <div className="md:col-span-2"><input {...register(`direcciones.${index}.numero_ext` as const)} placeholder="N.Ext" className="w-full bg-background border border-input rounded-md px-3 py-1.5 text-sm" /></div>
                                        <div className="md:col-span-2"><input {...register(`direcciones.${index}.cp` as const)} placeholder="C.P." className="w-full bg-background border border-input rounded-md px-3 py-1.5 text-sm" /></div>
                                        <div className="md:col-span-3 flex justify-end">
                                            <Button type="button" variant="ghost" size="icon" onClick={() => removeDireccion(index)} className="text-rose-500 hover:text-rose-600 hover:bg-rose-50">
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                                {direccionesFields.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Sin direcciones múltiples.</p>}
                            </div>
                        </>
                    )}

                </div>

                {/* Columna Derecha: Documentos (Ambos) y Fotos (Asesor) */}
                <div className="space-y-6">
                    <div className="bg-card border border-border p-6 rounded-xl shadow-sm sticky top-6">
                        <div className="border-b border-border pb-3 mb-4"><h3 className="font-semibold text-lg">Documentación Adjunta</h3></div>
                        <p className="text-xs text-muted-foreground mb-4">Se permiten PDF, JPG, PNG menores a 5MB.</p>

                        <div className="space-y-4">
                            {[
                                { id: 'doc_constancia', label: 'Constancia Situación Fiscal', req: true },
                                { id: 'doc_domicilio', label: 'Comprobante Domicilio', req: true },
                                { id: 'doc_ine', label: 'INE Representante Legal', req: false },
                                { id: 'doc_acta', label: 'Acta Constitutiva', req: false }
                            ].map(doc => (
                                <div key={doc.id} className="border border-border rounded-lg p-3 bg-muted/10">
                                    <label className="text-sm font-medium block mb-2">{doc.label} {doc.req && <span className="text-rose-500">*</span>}</label>
                                    {!files[doc.id] ? (
                                        <div className="relative">
                                            <input type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => handleFileChange(e, doc.id)} />
                                            <Button type="button" variant="outline" size="sm" className="w-full border-dashed"><Upload className="w-4 h-4 mr-2" /> Seleccionar</Button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-between bg-primary/10 text-primary text-xs p-2 rounded-md font-medium">
                                            <span className="truncate max-w-[150px]">{(files[doc.id] as File).name}</span>
                                            <button type="button" onClick={() => removeFile(doc.id)}><Trash2 className="w-3.5 h-3.5" /></button>
                                        </div>
                                    )}
                                </div>
                            ))}

                            {isManager && (
                                <div className="border border-blue-200 dark:border-blue-900/50 rounded-lg p-3 bg-blue-50/30 dark:bg-blue-900/10">
                                    <label className="text-sm font-medium block mb-2 text-blue-800 dark:text-blue-300">Fotografías del Local <span className="text-xs font-normal text-muted-foreground block">Puedes subir múltiples.</span></label>
                                    <div className="relative mb-2">
                                        <input type="file" multiple className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" accept=".png,.jpg,.jpeg" onChange={(e) => handleFileChange(e, 'fotos_establecimiento', true)} />
                                        <Button type="button" variant="outline" size="sm" className="w-full border-dashed border-blue-300 text-blue-700 bg-transparent hover:bg-blue-100"><Plus className="w-4 h-4 mr-2" /> Agregar fotos</Button>
                                    </div>

                                    {Array.isArray(files['fotos_establecimiento']) && (files['fotos_establecimiento'] as File[]).map((f, i) => (
                                        <div key={i} className="flex items-center justify-between text-xs p-1 mt-1 rounded bg-blue-100/50 dark:bg-blue-800/40 text-blue-800 dark:text-blue-200">
                                            <span className="truncate max-w-[150px]">{f.name}</span>
                                            <button type="button" onClick={() => removeFile('fotos_establecimiento', i)}><Trash2 className="w-3.5 h-3.5" /></button>
                                        </div>
                                    ))}
                                </div>
                            )}

                        </div>

                        <div className="mt-8 pt-6 border-t border-border">
                            <Button type="submit" size="lg" className="w-full h-12 text-base" disabled={isSubmitting}>
                                {isSubmitting ? (
                                    <>
                                        <div className="w-5 h-5 mr-3 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                                        Guardando Expediente...
                                    </>
                                ) : (
                                    <>Completar Registro <ChevronRight className="w-5 h-5 ml-2" /></>
                                )}
                            </Button>
                            <p className="text-[11px] text-center text-muted-foreground mt-3 leading-tight">
                                Al guardar, los documentos se asignarán en el servidor, permitiendo validar si el expediente califica como "Completo" o "Borrador".
                            </p>
                        </div>

                    </div>
                </div>
            </div>
        </form>
    );
}
