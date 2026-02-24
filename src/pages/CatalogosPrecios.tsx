import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/contexts/UserContext";
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

export default function CatalogosPrecios() {
    const { currentUser, isManager } = useAuth();
    const navigate = useNavigate();
    const [file, setFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Proteccion de ruta
    useEffect(() => {
        // Solo directivos y administradores pueden usarlo. 
        if (!isManager) {
            setUploadError("Acceso Denegado. No tienes permisos para visualizar esta sección.");
        }
    }, [isManager]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFile(e.target.files[0]);
            setUploadError(null);
            setUploadSuccess(null);
        }
    };

    const handleUpload = async () => {
        if (!file) {
            setUploadError("Por favor selecciona un archivo.");
            return;
        }

        setIsUploading(true);
        setUploadError(null);
        setUploadSuccess(null);

        const formData = new FormData();
        formData.append("file", file);
        formData.append("user_rol", currentUser.rol);
        // Pasamos el ID del usuario para el registro en catalogos_precios (subido_por)
        if (currentUser.id) {
            formData.append("user_id", String(currentUser.id));
        }

        try {
            const res = await fetch("http://localhost:3001/api/catalogos/precios/upload", {
                method: "POST",
                body: formData,
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Ocurrió un error al procesar el archivo.");
            }

            setUploadSuccess(data.message || "Catálogo actualizado correctamente");
            setFile(null);
            if (fileInputRef.current) fileInputRef.current.value = "";

            // Pop-up en pantalla alert 
            alert("Catálogo actualizado correctamente");

            // Redirige de vuelta al panel principal de gerencia (dashboard principal o donde corresponda)
            setTimeout(() => {
                navigate("/");
            }, 1000);

        } catch (error: any) {
            setUploadError(error.message);
        } finally {
            setIsUploading(false);
        }
    };

    if (uploadError && uploadError.includes("Acceso Denegado")) {
        return (
            <div className="flex items-center justify-center h-[80vh] bg-background">
                <div className="text-center space-y-4 max-w-md p-6 bg-card border border-border rounded-xl shadow-lg">
                    <AlertCircle className="w-16 h-16 text-rose-500 mx-auto" />
                    <h2 className="text-2xl font-bold tracking-tight">Acceso Bloqueado</h2>
                    <p className="text-muted-foreground">{uploadError}</p>
                    <Button onClick={() => navigate("/")} className="mt-4 w-full">Volver al inicio</Button>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div className="flex items-center gap-4 border-b border-border pb-6">
                <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-full">
                    <ChevronLeft className="w-5 h-5" />
                </Button>
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Carga de Catálogo de Precios</h2>
                    <p className="text-muted-foreground mt-1">
                        Sube un archivo de Excel (.xls, .xlsx) para actualizar masivamente los precios y productos.
                    </p>
                </div>
            </div>

            <div className="bg-card border border-border rounded-xl shadow-sm p-8">
                <div className="space-y-6">
                    <div>
                        <h3 className="text-lg font-semibold mb-2">Instrucciones:</h3>
                        <ul className="list-disc list-inside text-sm text-muted-foreground space-y-2">
                            <li>El archivo debe contener el encabezado en la primera fila.</li>
                            <li>Asegúrate de tener las siguientes 6 columnas en orden exacto: <strong className="text-foreground">Código, Descripción, Precio de lista, Precio estrátegico, Moneda, Marca</strong>.</li>
                            <li>Este proceso <strong className="text-rose-500">borrará por completo</strong> el historial y todos los datos actuales de la tabla.</li>
                        </ul>
                    </div>

                    <div className="border-2 border-dashed border-border hover:border-primary/50 transition-colors rounded-xl p-10 flex flex-col items-center justify-center gap-4 text-center cursor-pointer"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                            <FileSpreadsheet className="w-8 h-8" />
                        </div>
                        <div>
                            <p className="font-semibold text-lg">{file ? file.name : "Seleccionar archivo Excel"}</p>
                            <p className="text-sm text-muted-foreground mt-1">Haz clic aquí para buscar en tu computadora</p>
                        </div>
                        <input
                            type="file"
                            className="hidden"
                            accept=".xls,.xlsx"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                        />
                    </div>

                    {uploadError && (
                        <div className="bg-rose-500/10 text-rose-500 p-4 rounded-lg flex items-start gap-3 text-sm">
                            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                            <p>{uploadError}</p>
                        </div>
                    )}

                    {uploadSuccess && (
                        <div className="bg-emerald-500/10 text-emerald-500 p-4 rounded-lg flex items-start gap-3 text-sm">
                            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                            <p>{uploadSuccess}</p>
                        </div>
                    )}

                    <div className="flex justify-end pt-4">
                        <Button
                            size="lg"
                            onClick={handleUpload}
                            disabled={!file || isUploading}
                            className="w-full sm:w-auto"
                        >
                            {isUploading ? (
                                <>
                                    <div className="w-4 h-4 mr-2 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                                    Procesando...
                                </>
                            ) : (
                                <>
                                    <Upload className="w-4 h-4 mr-2" />
                                    Actualizar Catálogo
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
