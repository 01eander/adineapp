import { useState } from "react";
import { useAuth } from "@/contexts/UserContext";
import {
    Upload,
    FileSpreadsheet,
    RefreshCw,
    CheckCircle2,
    XCircle,
    AlertCircle,
    UserCheck,
    UserX,
    ArrowRight,
    Check,
    ShieldAlert
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface PreviewRow {
    excel_nombre: string;
    dias_detectados: number;
    matched_user: { id: number; nombre: string } | null;
    confidence: string;
    periodo?: number;
}

export default function VacacionesCarga() {
    const { currentUser } = useAuth();

    const [file, setFile] = useState<File | null>(null);
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [preview, setPreview] = useState<PreviewRow[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isHR = ['admin', 'rh'].includes(currentUser.rol);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const f = e.target.files[0];
            if (!f.name.endsWith('.xls') && !f.name.endsWith('.xlsx')) {
                setError("Formato inválido. Solo archivos Excel (.xls, .xlsx)");
                return;
            }
            setFile(f);
            setError(null);
        }
    };

    // STEP 1 → 2: Upload & Preview
    const handlePreview = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) return;
        setIsSubmitting(true);
        setError(null);

        try {
            const formData = new FormData();
            formData.append("user_rol", currentUser.rol);
            formData.append("file", file);

            const res = await fetch("http://localhost:3001/api/rh/vacaciones/import/preview", {
                method: "POST",
                body: formData
            });

            if (!res.ok) {
                const d = await res.json();
                throw new Error(d.error || "Error procesando el archivo.");
            }

            const data = await res.json();
            setPreview(data.preview || []);
            setStep(2);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // STEP 2 → 3: Commit
    const handleCommit = async () => {
        setIsSubmitting(true);
        setError(null);

        try {
            const res = await fetch("http://localhost:3001/api/rh/vacaciones/import/commit", {
                method: "POST",
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_rol: currentUser.rol,
                    payload: preview
                })
            });

            if (!res.ok) {
                const d = await res.json();
                throw new Error(d.error || "Fallo al insertar datos.");
            }

            const data = await res.json();
            alert(data.message);
            setStep(3);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReset = () => {
        setFile(null);
        setPreview([]);
        setStep(1);
        setError(null);
    };

    if (!isHR) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4">
                <ShieldAlert className="w-16 h-16 text-rose-500/50" />
                <h2 className="text-2xl font-bold">Acceso Restringido</h2>
                <p className="text-muted-foreground">Solo Administradores y el departamento de RH pueden usar el cargador masivo.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 pb-12 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                        <Upload className="w-8 h-8 text-primary" /> Acreditación Masiva de Histórico
                    </h2>
                    <p className="text-muted-foreground mt-2">Importa desde Excel los días de vacaciones que el personal ya consumió en años anteriores.</p>
                </div>
            </div>

            {/* Steps Indicator */}
            <div className="flex items-center gap-2 text-sm font-medium">
                <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${step >= 1 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>1. Subir Excel</span>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
                <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${step >= 2 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>2. Previsualizar</span>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
                <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${step >= 3 ? 'bg-emerald-600 text-white' : 'bg-muted text-muted-foreground'}`}>3. Aplicado ✓</span>
            </div>

            {error && (
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 p-3 rounded-lg text-sm font-medium flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> <p>{error}</p>
                </div>
            )}

            {/* STEP 1: FILE UPLOAD */}
            {step === 1 && (
                <form onSubmit={handlePreview}>
                    <div className="bg-card border border-border rounded-xl shadow-sm p-8">
                        <div className="relative max-w-xl mx-auto">
                            <input type="file" accept=".xls,.xlsx" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" onChange={handleFileChange} />
                            <div className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors ${file ? 'border-primary/50 bg-primary/5' : 'border-border/60 hover:border-primary/50 hover:bg-muted/50'}`}>
                                {file ? (
                                    <div className="space-y-2">
                                        <FileSpreadsheet className="w-12 h-12 mx-auto text-primary" />
                                        <p className="font-bold text-lg text-primary">{file.name}</p>
                                        <p className="text-sm text-muted-foreground">{(file.size / 1024).toFixed(2)} KB listos para análisis</p>
                                        <p className="text-xs text-muted-foreground border-t border-primary/20 pt-2 mt-2">El algoritmo de búsqueda borrosa comparará los nombres del Excel con la base de datos de empleados.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <Upload className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3" />
                                        <p className="font-medium text-foreground">Arrastra o selecciona el Excel de Histórico</p>
                                        <p className="text-xs text-muted-foreground">Columnas esperadas: <code className="bg-muted px-1 py-0.5 rounded text-[10px]">Nombre</code>, <code className="bg-muted px-1 py-0.5 rounded text-[10px]">Dias</code></p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end mt-6">
                            <Button type="submit" disabled={isSubmitting || !file} className="min-w-[180px] shadow-md font-bold">
                                {isSubmitting ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Analizando...</> : 'Analizar y Previsualizar'}
                            </Button>
                        </div>
                    </div>
                </form>
            )}

            {/* STEP 2: PREVIEW TABLE */}
            {step === 2 && (
                <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-border bg-muted/20">
                        <h3 className="font-bold text-lg">Previsualización del Matching Inteligente</h3>
                        <p className="text-sm text-muted-foreground mt-1">Verifica que las coincidencias sean correctas antes de impactar la base de datos.</p>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-muted-foreground uppercase bg-muted/30 border-b border-border">
                                <tr>
                                    <th className="px-5 py-3.5 font-semibold">Nombre en Excel</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">Días Detectados</th>
                                    <th className="px-5 py-3.5 font-semibold">Empleado Enlazado (DB)</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">Confianza</th>
                                    <th className="px-5 py-3.5 font-semibold text-center">Estado</th>
                                </tr>
                            </thead>
                            <tbody>
                                {preview.map((row, i) => {
                                    const conf = parseFloat(row.confidence);
                                    return (
                                        <tr key={i} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
                                            <td className="px-5 py-3 font-medium">{row.excel_nombre}</td>
                                            <td className="px-5 py-3 text-center font-bold text-lg">{row.dias_detectados}</td>
                                            <td className="px-5 py-3">
                                                {row.matched_user ? (
                                                    <div className="flex items-center gap-2">
                                                        <UserCheck className="w-4 h-4 text-emerald-500" />
                                                        <span className="font-semibold">{row.matched_user.nombre}</span>
                                                        <span className="text-[10px] text-muted-foreground">(ID: {row.matched_user.id})</span>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-2 text-rose-500">
                                                        <UserX className="w-4 h-4" />
                                                        <span className="font-medium">Sin coincidencia</span>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-5 py-3 text-center">
                                                <span className={`font-bold ${conf >= 80 ? 'text-emerald-600' : conf >= 50 ? 'text-amber-600' : 'text-rose-500'}`}>
                                                    {row.confidence}%
                                                </span>
                                            </td>
                                            <td className="px-5 py-3 text-center">
                                                {row.matched_user ? (
                                                    <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto" />
                                                ) : (
                                                    <XCircle className="w-5 h-5 text-rose-300 mx-auto" />
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="p-4 border-t border-border flex justify-between items-center">
                        <Button variant="outline" onClick={handleReset}>
                            Cancelar y Reiniciar
                        </Button>
                        <Button onClick={handleCommit} disabled={isSubmitting} className="min-w-[180px] shadow-md font-bold bg-emerald-600 hover:bg-emerald-700">
                            {isSubmitting ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Insertando...</> : <><Check className="w-4 h-4 mr-2" /> Aplicar al Sistema</>}
                        </Button>
                    </div>
                </div>
            )}

            {/* STEP 3: SUCCESS */}
            {step === 3 && (
                <div className="bg-card border border-border rounded-xl shadow-sm p-12 text-center max-w-xl mx-auto">
                    <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                    </div>
                    <h3 className="text-2xl font-bold mb-2">Histórico Aplicado Exitosamente</h3>
                    <p className="text-muted-foreground mb-6">Los días registrados ahora serán considerados por el motor de saldos LFT al calcular las vacaciones disponibles de cada empleado.</p>
                    <Button onClick={handleReset} variant="outline">Nueva Importación</Button>
                </div>
            )}
        </div>
    );
}
