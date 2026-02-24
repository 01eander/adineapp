import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/UserContext";
import { FolderOpen, PackageSearch, ShieldAlert, ArrowRight, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface Familia {
    id: number;
    nombre: string;
    slug: string;
    orden: number;
}

export default function Repositorio() {
    const { currentUser, isManager } = useAuth();
    const navigate = useNavigate();

    const [familias, setFamilias] = useState<Familia[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Permisos de subida (Gerencia, Admin, Coordinador, Finanzas)
    // Asesor y Cliente NO pueden subir.
    const canUpload = isManager || currentUser.rol === 'finanzas' || currentUser.rol === 'coordinador';

    const fetchFamilias = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch(`http://localhost:3001/api/repositorio/familias?user_rol=${currentUser.rol}`);
            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || "Ocurrió un error al cargar el repositorio.");
            }
            const data = await res.json();
            setFamilias(data);
        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchFamilias();
    }, [currentUser.rol]);

    return (
        <div className="space-y-6 pb-12">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Repositorio Documental</h2>
                    <p className="text-muted-foreground mt-2">Plataforma segura de distribución de manuales, catálogos y archivos técnicos.</p>
                </div>
            </div>

            {error && (
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 p-4 rounded-lg flex items-center gap-3">
                    <ShieldAlert className="w-5 h-5 shrink-0" />
                    <p className="text-sm font-medium">{error}</p>
                </div>
            )}

            {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-pulse">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="h-32 bg-muted rounded-xl"></div>
                    ))}
                </div>
            ) : familias.length === 0 && !error ? (
                <div className="bg-card border border-border p-12 rounded-xl text-center shadow-sm">
                    <PackageSearch className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
                    <h3 className="text-xl font-bold text-foreground mb-2">Bóveda Vacía</h3>
                    <p className="text-muted-foreground max-w-md mx-auto">No hay carpetas o documentos clasificados disponsibles bajo tu nivel de acceso actual.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {familias.map((familia) => (
                        <div
                            key={familia.id}
                            onClick={() => navigate(`/repositorio/${familia.id}`)}
                            className="bg-card border border-border hover:border-primary/50 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all cursor-pointer group relative overflow-hidden flex flex-col items-center text-center"
                        >
                            <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

                            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                                <FolderOpen className="w-8 h-8 text-primary shadow-sm" style={{ fill: "currentColor", fillOpacity: 0.2 }} />
                            </div>

                            <h3 className="font-bold text-lg text-foreground group-hover:text-primary transition-colors">
                                {familia.nombre}
                            </h3>

                            <div className="mt-4 flex items-center text-xs font-semibold uppercase tracking-wider text-muted-foreground group-hover:text-primary transition-colors">
                                Explorar <ArrowRight className="w-3.5 h-3.5 ml-1 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
