import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/UserContext";
import { ArrowLeft, FileText, Download, Trash2, Upload, Search, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import RepositorioUploadModal from "./RepositorioUploadModal";

interface RepoDoc {
    id: number;
    familia_id: number;
    titulo: string;
    descripcion: string;
    filename_original: string;
    ext: string;
    size_bytes: number;
    uploaded_by: string;
    creado_en: string;
    permisos?: string;
}

export default function RepositorioFolder() {
    const { id: familiaId } = useParams();
    const { currentUser, isManager } = useAuth();
    const navigate = useNavigate();

    const [docs, setDocs] = useState<RepoDoc[]>([]);
    const [familiaNombre, setFamiliaNombre] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");

    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

    const canUploadOrDelete = isManager || currentUser.rol === 'finanzas' || currentUser.rol === 'coordinador';

    const fetchFolderData = async () => {
        setIsLoading(true);
        setError(null);
        try {
            // First get the folder name for header
            const famRes = await fetch(`http://localhost:3001/api/repositorio/familias?user_rol=${currentUser.rol}`);
            if (famRes.ok) {
                const familias = await famRes.json();
                const currentFam = familias.find((f: any) => f.id === Number(familiaId));
                if (currentFam) setFamiliaNombre(currentFam.nombre);
                else throw new Error("Acceso denegado a esta familia.");
            }

            // Then get docs
            const res = await fetch(`http://localhost:3001/api/repositorio/docs/${familiaId}?user_rol=${currentUser.rol}`);
            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || "No se pudo leer el contenido de la carpeta.");
            }
            const data = await res.json();
            setDocs(data);

        } catch (e: any) {
            setError(e.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (familiaId) fetchFolderData();
    }, [familiaId, currentUser.rol]);

    const handleDownload = async (docId: number, filename: string) => {
        try {
            // Trigger browser download via anchor tag with the backend download endpoint
            const res = await fetch(`http://localhost:3001/api/repositorio/download/${docId}?user_rol=${currentUser.rol}`);

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error);
            }

            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = filename; // Frontend suggests original filename
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);

        } catch (err: any) {
            alert(err.message || 'Error de descarga.');
        }
    };

    const handleDelete = async (docId: number) => {
        if (!canUploadOrDelete) return;

        if (window.confirm("¿Seguro que deseas eliminar este archivo del servidor de forma permanente? Esta acción borrará el físico.")) {
            try {
                const res = await fetch(`http://localhost:3001/api/repositorio/doc/${docId}`, {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ user_rol: currentUser.rol })
                });

                if (!res.ok) {
                    const err = await res.json();
                    throw new Error(err.error);
                }

                alert("Archivo depurado.");
                fetchFolderData();

            } catch (err: any) {
                alert(err.message);
            }
        }
    };

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = 2;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    };

    const filteredDocs = docs.filter(d =>
        d.titulo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.descripcion && d.descripcion.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    return (
        <div className="space-y-6 pb-20">
            {/* Cabecera Clásica */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-6">
                <div className="flex items-center gap-3">
                    <Button variant="ghost" size="icon" onClick={() => navigate("/repositorio")} className="shrink-0 group">
                        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                    </Button>
                    <div>
                        <h2 className="text-3xl font-bold tracking-tight text-primary flex items-center gap-2">
                            {familiaNombre || "Carpeta"}
                        </h2>
                        <p className="text-sm text-muted-foreground mt-1">Explorador de archivos clasificados</p>
                    </div>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Buscar en esta carpeta..."
                            className="w-full pl-9 pr-4 py-2 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    {canUploadOrDelete && (
                        <Button onClick={() => setIsUploadModalOpen(true)} className="shadow-sm">
                            <Upload className="w-4 h-4 mr-2" /> Subir
                        </Button>
                    )}
                </div>
            </div>

            {error ? (
                <div className="p-12 text-center text-rose-500 max-w-lg mx-auto space-y-4">
                    <ShieldAlert className="w-16 h-16 mx-auto opacity-50" />
                    <h3 className="text-xl font-bold">Infantería Bloqueada</h3>
                    <p>{error}</p>
                </div>
            ) : isLoading ? (
                <div className="space-y-3">
                    {[1, 2, 3].map(i => <div key={i} className="h-20 bg-muted/50 rounded-xl animate-pulse"></div>)}
                </div>
            ) : docs.length === 0 ? (
                <div className="text-center py-24 bg-card border border-border rounded-xl">
                    <FileText className="w-16 h-16 mx-auto text-muted-foreground/20 mb-4" />
                    <p className="text-lg font-medium">Bóveda Vacía</p>
                    <p className="text-sm text-muted-foreground">No hay documentos técnicos disponibles aún aquí.</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredDocs.map((doc) => (
                        <div key={doc.id} className="group bg-card border border-border hover:border-primary/40 rounded-xl p-4 flex flex-col sm:flex-row items-center gap-4 shadow-sm hover:shadow-md transition-all">
                            {/* Icono Tipo de Archivo */}
                            <div className="shrink-0 w-12 h-12 rounded-lg bg-primary/5 flex items-center justify-center border border-primary/10">
                                <span className="font-bold text-xs uppercase tracking-widest text-primary/80" style={{ fontSize: doc.ext.length > 4 ? '9px' : '11px' }}>
                                    {doc.ext.replace('.', '')}
                                </span>
                            </div>

                            {/* Meta Data */}
                            <div className="flex-1 min-w-0 text-center sm:text-left">
                                <h4 className="font-bold text-base text-foreground break-words">{doc.titulo}</h4>
                                {doc.descripcion && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2 md:line-clamp-1">{doc.descripcion}</p>}

                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                                    <span>{formatBytes(doc.size_bytes)}</span>
                                    <span>•</span>
                                    <span>{dayjs(doc.creado_en).format('DD MMM YYYY')}</span>
                                    <span>•</span>
                                    <span>Por: {doc.uploaded_by}</span>
                                    {isManager && doc.permisos && (
                                        <>
                                            <span>•</span>
                                            <span className="text-amber-600/70 border border-amber-500/20 bg-amber-500/5 px-1.5 rounded" title="Roles con acceso">
                                                ACL: {doc.permisos}
                                            </span>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2 w-full sm:w-auto mt-4 sm:mt-0 pt-4 sm:pt-0 border-t sm:border-0 border-border">
                                <Button
                                    className="flex-1 sm:flex-none"
                                    onClick={() => handleDownload(doc.id, doc.filename_original)}
                                >
                                    <Download className="w-4 h-4 mr-2" /> Decodificar
                                </Button>

                                {canUploadOrDelete && (
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 hover:border-rose-500/20"
                                        onClick={() => handleDelete(doc.id)}
                                        title="Eliminar del servidor permanentemente"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    ))}

                    {filteredDocs.length === 0 && (
                        <div className="text-center py-12">
                            <p className="text-muted-foreground">No hay resultados para "{searchQuery}"</p>
                        </div>
                    )}
                </div>
            )}

            {isUploadModalOpen && (
                <RepositorioUploadModal
                    familiaId={Number(familiaId)}
                    familiaNombre={familiaNombre}
                    onClose={() => setIsUploadModalOpen(false)}
                    onSuccess={fetchFolderData}
                />
            )}
        </div>
    );
}
