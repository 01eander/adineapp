import { useState, useEffect } from "react";
import { Search, RefreshCw, CheckCircle2, Plus } from "lucide-react";
import { CreateClientDialog } from "../components/CreateClientDialog";
import { Button } from "../components/ui/button";

interface Cliente {
    id: number;
    nombre: string;
    vendedor_asignado: number | null;
    vendedor_nombre: string;
    actualizado_en: string;
}

interface Vendedor {
    id: number;
    nombre: string;
    tipo: string;
}

export default function Clientes() {
    const [clientes, setClientes] = useState<Cliente[]>([]);
    const [vendedores, setVendedores] = useState<Vendedor[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState<number | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [errorMsg, setErrorMsg] = useState("");
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        setErrorMsg("");
        try {
            const [resClientes, resVendedores] = await Promise.all([
                fetch("http://localhost:3001/api/clientes"),
                fetch("http://localhost:3001/api/vendedores")
            ]);

            if (!resClientes.ok || !resVendedores.ok) {
                throw new Error("Error de conexión con el backend");
            }

            const dataClientes = await resClientes.json();
            const dataVendedores = await resVendedores.json();

            // Handle potential backend sending an error object wrapper instead of an array
            setClientes(Array.isArray(dataClientes) ? dataClientes : []);
            setVendedores(Array.isArray(dataVendedores) ? dataVendedores : []);
        } catch (error) {
            console.error(error);
            setErrorMsg("No se pudieron cargar los datos. Verifica que la base de datos esté conectada correctamente.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAssign = async (clienteId: number, vendedorId: string) => {
        setSaving(clienteId);
        try {
            const response = await fetch(`http://localhost:3001/api/clientes/${clienteId}/vendedor`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ vendedor_id: vendedorId ? parseInt(vendedorId) : null })
            });

            if (!response.ok) throw new Error("Error al guardar");

            // Update local state to reflect change immediately without refetching all
            const vendedorObj = vendedores.find(v => v.id === parseInt(vendedorId));
            const newName = vendedorObj ? vendedorObj.nombre : "Sin Asignar";
            setClientes(clientes.map(c =>
                c.id === clienteId
                    ? { ...c, vendedor_asignado: vendedorId ? parseInt(vendedorId) : null, vendedor_nombre: newName }
                    : c
            ));
        } catch (error) {
            console.error("Error asignando:", error);
            alert("Ocurrió un error al asignar el vendedor.");
        } finally {
            setSaving(null);
        }
    };

    const filteredClientes = clientes.filter(c =>
        (c.nombre || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.vendedor_nombre || "").toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">Clientes</h2>
                    <p className="text-muted-foreground mt-2">Gestiona qué vendedor o asesor atiende a cada cliente.</p>
                </div>
                <div className="flex gap-3">
                    <Button
                        variant="outline"
                        onClick={fetchData}
                        className="flex items-center gap-2"
                        disabled={loading}
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        Actualizar
                    </Button>
                    <Button onClick={() => setIsCreateDialogOpen(true)} className="flex items-center gap-2">
                        <Plus className="w-4 h-4" />
                        Nuevo Cliente
                    </Button>
                </div>
            </div>

            <CreateClientDialog
                open={isCreateDialogOpen}
                onOpenChange={setIsCreateDialogOpen}
                vendedores={vendedores}
                onClientCreated={fetchData}
            />

            {errorMsg && (
                <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-md text-destructive text-sm font-medium">
                    {errorMsg}
                </div>
            )}

            <div className="bg-card border border-border rounded-lg overflow-hidden shadow-sm">
                <div className="p-4 border-b border-border flex items-center gap-3 bg-muted/30">
                    <Search className="w-5 h-5 text-muted-foreground" />
                    <input
                        type="text"
                        placeholder="Buscar cliente o vendedor..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="bg-transparent border-none focus:outline-none text-sm w-full placeholder:text-muted-foreground"
                    />
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-muted-foreground uppercase bg-muted/50">
                            <tr>
                                <th className="px-6 py-4 font-semibold">Cliente</th>
                                <th className="px-6 py-4 font-semibold">Vendedor Actual</th>
                                <th className="px-6 py-4 font-semibold w-80">Asignar / Cambiar</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading ? (
                                <tr>
                                    <td colSpan={3} className="px-6 py-8 text-center text-muted-foreground">
                                        Cargando datos...
                                    </td>
                                </tr>
                            ) : filteredClientes.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className="px-6 py-8 text-center text-muted-foreground">
                                        No se encontraron clientes.
                                    </td>
                                </tr>
                            ) : (
                                filteredClientes.map(cliente => (
                                    <tr key={cliente.id} className="hover:bg-muted/30 transition-colors">
                                        <td className="px-6 py-4 font-medium">{cliente.nombre}</td>
                                        <td className="px-6 py-4">
                                            {cliente.vendedor_asignado ? (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20">
                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                    {cliente.vendedor_nombre}
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20">
                                                    Sin Asignar
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <select
                                                    disabled={saving === cliente.id}
                                                    value={cliente.vendedor_asignado || ""}
                                                    onChange={(e) => handleAssign(cliente.id, e.target.value)}
                                                    className="w-full bg-background border border-input rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
                                                >
                                                    <option value="">-- Quitar / Ninguno --</option>
                                                    {vendedores.map(v => (
                                                        <option key={v.id} value={v.id}>
                                                            {v.nombre} ({v.tipo})
                                                        </option>
                                                    ))}
                                                </select>
                                                {saving === cliente.id ? (
                                                    <RefreshCw className="w-4 h-4 text-muted-foreground animate-spin flex-shrink-0" />
                                                ) : (
                                                    <div className="w-4 h-4 flex-shrink-0" />
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
