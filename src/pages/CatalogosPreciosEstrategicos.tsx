import { useState, useRef } from "react";
import { useAuth } from "@/contexts/UserContext";
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2, FileX2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

export default function CatalogosPreciosEstrategicos() {
    const { currentUser } = useAuth();
    const navigate = useNavigate();
    const [file, setFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);

    // States for custom UI views
    const [errorData, setErrorData] = useState<{ titulo: string, motivo: string } | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFile(e.target.files[0]);
            setErrorData(null);
            setSuccessMessage(null);
        }
    };

    const handleUpload = async () => {
        if (!file) {
            alert("Por favor selecciona un archivo.");
            return;
        }

        setIsUploading(true);
        setErrorData(null);
        setSuccessMessage(null);

        const formData = new FormData();
        formData.append("file", file);
        formData.append("user_rol", currentUser.rol);

        try {
            const res = await fetch("http://localhost:3001/api/catalogos/precios-estrategicos/upload", {
                method: "POST",
                body: formData,
            });

            const data = await res.json();

            if (!res.ok) {
                // Lanzamos a la captura para el layout rojo
                throw new Error(JSON.stringify({
                    titulo: data.error || "Error Desconocido",
                    motivo: data.motivo || "No fue posible comunicarse adecuadamente con el servidor al procesar el archivo."
                }));
            }

            // Exito
            setSuccessMessage(data.message);
            setFile(null);
            if (fileInputRef.current) fileInputRef.current.value = "";

        } catch (error: any) {
            try {
                const parsed = JSON.parse(error.message);
                setErrorData(parsed);
            } catch (e) {
                // Fallback if not JSON string
                setErrorData({ titulo: "Error de Conexión", motivo: error.message });
            }
        } finally {
            setIsUploading(false);
        }
    };

    const resetUI = () => {
        setErrorData(null);
        setSuccessMessage(null);
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    // ----- VISTA DE EXITO -----
    if (successMessage) {
        return (
            <div className="flex flex-col flex-1 items-center justify-center p-8 mt-12 space-y-8 animate-in fade-in zoom-in duration-300">
                <div className="bg-emerald-500/10 p-6 rounded-full">
                    <CheckCircle2 className="w-24 h-24 text-emerald-500" />
                </div>
                <div className="text-center max-w-2xl space-y-4">
                    <h2 className="text-4xl font-bold tracking-tight text-foreground">
                        {successMessage}
                    </h2>
                </div>
                <div className="flex justify-center gap-4 mt-8">
                    <Button size="lg" onClick={() => navigate("/")} className="font-semibold px-8">
                        Volver al Portal
                    </Button>
                    <Button size="lg" variant="outline" onClick={resetUI} className="px-8">
                        Subir otro archivo
                    </Button>
                </div>
            </div>
        );
    }

    // ----- VISTA DE ERROR MASSIVO -----
    if (errorData) {
        return (
            <div className="flex flex-col flex-1 items-center justify-center p-8 mt-12 space-y-8 animate-in fade-in zoom-in duration-300">
                <div className="bg-rose-500/10 p-6 rounded-full border-4 border-rose-500/20">
                    <FileX2 className="w-24 h-24 text-rose-500" />
                </div>
                <div className="text-center max-w-3xl space-y-4">
                    <h2 className="text-5xl font-black tracking-tighter text-rose-600 dark:text-rose-500 drop-shadow-sm uppercase">
                        {errorData.titulo}
                    </h2>
                    <div className="bg-card border-x-4 border-x-rose-500 p-6 rounded-lg text-lg text-muted-foreground font-medium shadow-sm break-words mt-4">
                        <span className="block text-sm text-foreground mb-2 font-bold uppercase tracking-widest opacity-60">Motivos Técnicos:</span>
                        {errorData.motivo}
                    </div>
                </div>
                <div className="flex justify-center mt-10">
                    <Button size="lg" variant="destructive" onClick={resetUI} className="font-bold px-10 h-14 text-lg rounded-xl shadow-lg border border-rose-600">
                        Entendido, intentar de nuevo
                    </Button>
                </div>
            </div>
        );
    }

    // ----- VISTA NORMAL -----
    return (
        <div className="max-w-5xl mx-auto space-y-8 h-full flex flex-col">
            <div>
                <h2 className="text-3xl font-bold tracking-tight">Precios Estratégicos</h2>
                <p className="text-muted-foreground mt-2 text-lg">
                    Sube y reemplaza masivamente listas de precios estratégicos al sistema.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-card border border-border rounded-xl shadow-sm p-6 space-y-4">
                        <h3 className="font-semibold text-lg flex items-center gap-2">
                            <AlertCircle className="w-5 h-5 text-amber-500" />
                            Reglas de Importación
                        </h3>
                        <ul className="text-sm text-muted-foreground space-y-3">
                            <li className="flex items-start gap-2">
                                <span className="bg-primary/20 text-primary rounded-full w-5 h-5 flex items-center justify-center text-xs shrink-0 mt-0.5">1</span>
                                <div><strong className="text-foreground">Columnas flexibles:</strong> Busca inteligentemente sinónimos como "código", "item", "precio público", etc. en la primera fila.</div>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="bg-primary/20 text-primary rounded-full w-5 h-5 flex items-center justify-center text-xs shrink-0 mt-0.5">2</span>
                                <div><strong className="text-foreground">Auto-Limpieza:</strong> Extrae los números puros. Omitirá dólares ($) y recortes en precios de manera automática.</div>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-full w-5 h-5 flex items-center justify-center text-xs shrink-0 mt-0.5 font-bold">!</span>
                                <div><strong className="text-foreground text-rose-500">Destrucción Masiva:</strong> Este proceso borrará totalmente el catálogo estratégico anterior garantizando el reemplazo.</div>
                            </li>
                            <li className="flex items-start gap-2">
                                <span className="bg-primary/20 text-primary rounded-full w-5 h-5 flex items-center justify-center text-xs shrink-0 mt-0.5">4</span>
                                <div><strong className="text-foreground">Marcas dinámicas:</strong> Si un producto no tiene marca documentada, tomará el "Nombre de la Pestaña" del archivo Excel.</div>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="lg:col-span-2">
                    <div className="bg-card border border-border rounded-xl shadow-sm p-8 flex flex-col items-center justify-center min-h-[400px]">

                        <div className="w-full">
                            <div
                                className="border-2 border-dashed border-border hover:border-primary/50 transition-colors rounded-3xl p-16 flex flex-col items-center justify-center gap-6 text-center cursor-pointer group bg-muted/10 shadow-inner"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300 group-hover:scale-110 shadow-lg">
                                    <FileSpreadsheet className="w-12 h-12" />
                                </div>
                                <div className="space-y-2">
                                    <p className="font-bold text-2xl tracking-tight text-foreground">
                                        {file ? file.name : "Subir archivo XLSX / XLS"}
                                    </p>
                                    <p className="text-muted-foreground text-base max-w-sm mx-auto">
                                        Haz clic para ubicar en tu dispositivo o arrastra el documento Excel aquí
                                    </p>
                                </div>

                                {file && (
                                    <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-500/10 text-emerald-500 rounded-full text-sm font-medium mt-2">
                                        <CheckCircle2 className="w-4 h-4" /> Archivo Listo: {(file.size / 1024 / 1024).toFixed(2)} MB
                                    </div>
                                )}

                                <input
                                    type="file"
                                    className="hidden"
                                    accept=".xls,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                                    ref={fileInputRef}
                                    onChange={handleFileChange}
                                />
                            </div>
                        </div>

                        <div className="w-full flex justify-center mt-10">
                            <Button
                                size="lg"
                                onClick={handleUpload}
                                disabled={!file || isUploading}
                                className="w-full sm:w-2/3 h-14 text-lg font-bold rounded-2xl shadow-lg border border-primary/20 transition-all hover:-translate-y-1 overflow-hidden relative"
                            >
                                {isUploading ? (
                                    <>
                                        <div className="absolute inset-0 bg-primary/20 overflow-hidden">
                                            <div className="w-1/2 h-full bg-primary/40 -skew-x-12 translate-x-[-100%] animate-[shimmer_2s_infinite]" />
                                        </div>
                                        <div className="flex items-center z-10">
                                            <div className="w-5 h-5 mr-3 border-4 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                                            Extrayendo, Limpiando e Insertando...
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <Upload className="w-5 h-5 mr-3" />
                                        Comenzar Operación Estratégica
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
