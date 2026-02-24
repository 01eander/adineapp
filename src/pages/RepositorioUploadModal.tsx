import { useState } from "react";
import { useAuth } from "@/contexts/UserContext";
import { Upload, X, ShieldAlert, FileText, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

interface RepositorioUploadModalProps {
    familiaId: number;
    familiaNombre: string;
    onClose: () => void;
    onSuccess: () => void;
}

const ROLES_DISPONIBLES = [
    { id: 'manager', label: 'Gerentes' },
    { id: 'admin', label: 'Administradores' },
    { id: 'gerencia', label: 'Dirección' },
    { id: 'coordinador', label: 'Coordinadores' },
    { id: 'finanzas', label: 'Finanzas' },
    { id: 'asesor', label: 'Fuerza de Ventas (Asesores)' },
    { id: 'cliente', label: 'Clientes Externos' },
];

export default function RepositorioUploadModal({ familiaId, familiaNombre, onClose, onSuccess }: RepositorioUploadModalProps) {
    const { currentUser } = useAuth();

    const [file, setFile] = useState<File | null>(null);
    const [titulo, setTitulo] = useState("");
    const [descripcion, setDescripcion] = useState("");
    const [rolesSeleccionados, setRolesSeleccionados] = useState<string[]>(['ALL']);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isAllSelected = rolesSeleccionados.includes('ALL');

    const handleRoleToggle = (rolId: string) => {
        if (isAllSelected) {
            setRolesSeleccionados([rolId]);
            return;
        }

        if (rolesSeleccionados.includes(rolId)) {
            const newRoles = rolesSeleccionados.filter(r => r !== rolId);
            setRolesSeleccionados(newRoles.length === 0 ? ['ALL'] : newRoles);
        } else {
            setRolesSeleccionados([...rolesSeleccionados, rolId]);
        }
    };

    const handleSelectAll = () => {
        setRolesSeleccionados(['ALL']);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFile(e.target.files[0]);
            if (!titulo) setTitulo(e.target.files[0].name.split('.')[0]);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) {
            setError("Debe seleccionar un archivo físico para encriptar.");
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            const formData = new FormData();
            formData.append("user_rol", currentUser.rol);
            formData.append("user_name", currentUser.nombre);
            formData.append("familia_id", String(familiaId));
            formData.append("titulo", titulo);
            formData.append("descripcion", descripcion);
            formData.append("roles", JSON.stringify(rolesSeleccionados));
            formData.append("file", file);

            const res = await fetch("http://localhost:3001/api/repositorio/upload", {
                method: "POST",
                body: formData
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || "Error al codificar el documento.");
            }

            onSuccess();
            onClose();

        } catch (err: any) {
            setError(err.message);
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-card w-full max-w-2xl rounded-2xl shadow-xl border border-border overflow-hidden animate-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b border-border bg-muted/30">
                    <div>
                        <h3 className="text-xl font-bold flex items-center gap-2">
                            <Upload className="w-5 h-5 text-primary" /> Subir a {familiaNombre}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">Configura el archivo y sus niveles de acceso (ACL)</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full">
                        <X className="w-5 h-5" />
                    </Button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">

                    {error && (
                        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 p-3 rounded-lg text-sm font-medium flex items-center gap-2">
                            <ShieldAlert className="w-4 h-4" /> {error}
                        </div>
                    )}

                    {/* File Drop Area */}
                    <div className="relative">
                        <input
                            type="file"
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                            onChange={handleFileChange}
                        />
                        <div className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors
                            ${file ? 'border-primary/50 bg-primary/5' : 'border-border/60 hover:border-primary/50 hover:bg-muted/50'}`}>

                            {file ? (
                                <div className="space-y-2">
                                    <FileText className="w-10 h-10 mx-auto text-primary" />
                                    <p className="font-bold text-lg text-primary">{file.name}</p>
                                    <p className="text-sm text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB listos para carga</p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <Upload className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
                                    <p className="font-medium text-foreground">Haz clic o arrastra un archivo aquí</p>
                                    <p className="text-xs text-muted-foreground">PDF, Excel, Word, ZIP o Imágenes</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Metadata */}
                    <div className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Título / Alias del Archivo *</label>
                            <input
                                required
                                type="text"
                                value={titulo}
                                onChange={(e) => setTitulo(e.target.value)}
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                placeholder="Ej. Manual Técnico V2.0"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Descripción (Opcional)</label>
                            <textarea
                                value={descripcion}
                                onChange={(e) => setDescripcion(e.target.value)}
                                className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary resize-none"
                                placeholder="Anotaciones breves..."
                            />
                        </div>
                    </div>

                    {/* Security ACL Matrix */}
                    <div className="space-y-3 pt-4 border-t border-border">
                        <div className="flex justify-between items-center">
                            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                <ShieldAlert className="w-3.5 h-3.5 text-amber-500" /> Control de Acceso (Privacidad)
                            </label>
                            <Button type="button" variant="ghost" size="sm" onClick={handleSelectAll} className={`h-7 text-xs ${isAllSelected ? 'bg-primary/10 text-primary' : 'text-muted-foreground'}`}>
                                Público (Toda la empresa)
                            </Button>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                            {ROLES_DISPONIBLES.map(rol => {
                                const isSelected = isAllSelected || rolesSeleccionados.includes(rol.id);
                                return (
                                    <div
                                        key={rol.id}
                                        onClick={() => handleRoleToggle(rol.id)}
                                        className={`px-3 py-2 rounded-lg border text-sm flex items-center gap-2 cursor-pointer transition-colors
                                            ${isSelected
                                                ? 'bg-primary/5 border-primary/30 text-foreground font-medium'
                                                : 'bg-background border-border hover:bg-muted text-muted-foreground'
                                            }`}
                                    >
                                        <div className={`w-4 h-4 rounded-sm flex items-center justify-center border ${isSelected ? 'bg-primary border-primary' : 'border-input'}`}>
                                            {isSelected && <Check className="w-3 h-3 text-primary-foreground" />}
                                        </div>
                                        {rol.label}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="pt-6 flex justify-end gap-3 border-t border-border">
                        <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
                        <Button type="submit" disabled={isSubmitting || !file} className="min-w-[140px] shadow-md font-bold">
                            {isSubmitting ? 'Encriptando...' : 'Subir Documento'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
