import { useState } from "react";
import { useAuth } from "@/contexts/UserContext";
import { Upload, X, ShieldAlert, FileSpreadsheet, Check, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AsistenciasImportModalProps {
    onClose: () => void;
    onSuccess: () => void;
}

export default function AsistenciasImportModal({ onClose, onSuccess }: AsistenciasImportModalProps) {
    const { currentUser } = useAuth();

    const [file, setFile] = useState<File | null>(null);
    const [step, setStep] = useState<1 | 2>(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [importResult, setImportResult] = useState<{ message: string, tasks: any[] } | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const selectedFile = e.target.files[0];
            if (!selectedFile.name.endsWith('.xls') && !selectedFile.name.endsWith('.xlsx')) {
                setError("Formato inválido. Por favor sube un archivo Excel (.xls o .xlsx) generado por HikVision.");
                return;
            }
            setFile(selectedFile);
            setError(null);
        }
    };

    // ETAPA 1: Importación Física y Parseo
    const handleImportSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) return;

        setIsSubmitting(true);
        setError(null);

        try {
            const formData = new FormData();
            formData.append("user_rol", currentUser.rol);
            formData.append("file", file);

            const res = await fetch("http://localhost:3001/api/rh/asistencias/import/hik", {
                method: "POST",
                body: formData
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || "Error interpretando el archivo importado.");
            }

            const data = await res.json();
            setImportResult({ message: data.message, tasks: data.recalc_tasks });
            setStep(2); // Pasar a etapa de cálculo

        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    // ETAPA 2: Motor de Cálculo Core
    const handleRecalculate = async () => {
        if (!importResult || importResult.tasks.length === 0) {
            onSuccess();
            onClose();
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            const res = await fetch("http://localhost:3001/api/rh/asistencias/recalc", {
                method: "POST",
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_rol: currentUser.rol,
                    tasks: importResult.tasks
                })
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || "Error inyectando el recálculo en la tabla de nómina.");
            }

            const data = await res.json();
            alert(data.message); // Notificar exito al HR
            onSuccess();
            onClose();

        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-card w-full max-w-xl rounded-2xl shadow-xl border border-border overflow-hidden animate-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b border-border bg-muted/30">
                    <div>
                        <h3 className="text-xl font-bold flex items-center gap-2">
                            <Upload className="w-5 h-5 text-primary" /> Analizador de Reloj Checador
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                            {step === 1 ? 'Importa los "Punches" del biométrico HikVision.' : 'Asimilando horarios para generar prenómina.'}
                        </p>
                    </div>
                    {!isSubmitting && (
                        <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full">
                            <X className="w-5 h-5" />
                        </Button>
                    )}
                </div>

                <div className="p-6 space-y-6">
                    {error && (
                        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 p-3 rounded-lg text-sm font-medium flex items-start gap-2">
                            <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" /> <p>{error}</p>
                        </div>
                    )}

                    {step === 1 ? (
                        <form onSubmit={handleImportSubmit} className="space-y-6">
                            {/* File Drop Area */}
                            <div className="relative">
                                <input
                                    type="file"
                                    accept=".xls,.xlsx"
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                    onChange={handleFileChange}
                                />
                                <div className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors
                                    ${file ? 'border-primary/50 bg-primary/5' : 'border-border/60 hover:border-primary/50 hover:bg-muted/50'}`}>

                                    {file ? (
                                        <div className="space-y-2">
                                            <FileSpreadsheet className="w-10 h-10 mx-auto text-primary" />
                                            <p className="font-bold text-lg text-primary">{file.name}</p>
                                            <p className="text-sm text-muted-foreground">{(file.size / 1024).toFixed(2)} KB listos para procesar</p>
                                            <p className="text-xs text-muted-foreground mt-2 border-t pt-2 border-primary/20">Se utilizará Hashing Criptográfico para ignorar registros duplicados.</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            <Upload className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
                                            <p className="font-medium text-foreground">Arrastra el Excel del Bio-Terminal aquí</p>
                                            <p className="text-xs text-muted-foreground">Solo se admiten libros Excel (.xls, .xlsx)</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="pt-2 flex justify-end gap-3 border-t border-border">
                                <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
                                <Button type="submit" disabled={isSubmitting || !file} className="min-w-[140px] shadow-md font-bold">
                                    {isSubmitting ? (
                                        <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Extrayendo...</>
                                    ) : 'Extraer Punches'}
                                </Button>
                            </div>
                        </form>
                    ) : (
                        <div className="space-y-6 text-center py-4">
                            <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-2">
                                <Check className="w-8 h-8 text-emerald-500" />
                            </div>

                            <div className="space-y-2">
                                <h4 className="text-xl font-bold">Importación Biométrica Exitosa</h4>
                                <p className="text-muted-foreground">{importResult?.message}</p>
                            </div>

                            <div className="p-4 bg-muted/40 rounded-xl border border-border text-sm text-left">
                                <p className="font-medium text-foreground mb-2 flex items-center gap-2">
                                    <RefreshCw className="w-4 h-4 text-primary" /> Siguiente Paso: Recálculo de Nómina
                                </p>
                                <p className="text-muted-foreground">El sistema ahora necesita ejecutar el algoritmo `rh_calc_day()` para cruzar estas {importResult?.tasks.length || 0} nuevas fechas contra los horarios asignados de cada empleado y determinar retardos y bonos.</p>
                            </div>

                            <Button
                                onClick={handleRecalculate}
                                disabled={isSubmitting || !importResult || importResult.tasks.length === 0}
                                className="w-full shadow-md font-bold h-12 text-md"
                            >
                                {isSubmitting ? (
                                    <><RefreshCw className="w-5 h-5 mr-3 animate-spin" /> Procesando Algoritmo...</>
                                ) : 'Iniciar Recálculo de Prenómina'}
                            </Button>

                            {importResult?.tasks.length === 0 && (
                                <p className="text-xs text-muted-foreground mt-4">No se detectaron nuevos punches. Todos estaban repetidos. Ya puedes cerrar.</p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
