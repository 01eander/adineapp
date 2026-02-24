import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UserCog, Ban } from "lucide-react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
// Remove DropdownMenu imports if not used anymore
// import { ... } from "@/components/ui/dropdown-menu";

interface User {
    id: number;
    email: string;
    type: string;
    status: string;
    created_at: string;
}

// Mock data initially to match the image, can be replaced by API call
const initialUsers: User[] = [
    { id: 1, email: "alberto.arrona@adine.com.mx", type: "asesor", status: "Activo", created_at: "2026-01-25 15:55:21" },
    { id: 2, email: "almacenleon@adine.com.mx", type: "Administrativo", status: "Activo", created_at: "2026-01-25 15:55:03" },
    { id: 3, email: "alberto.trevino@adine.com.mx", type: "asesor", status: "Activo", created_at: "2026-01-25 15:54:46" },
    { id: 4, email: "manuel.chavez@adine.com.mx", type: "Administrativo", status: "Activo", created_at: "2026-01-25 15:54:27" },
    { id: 5, email: "ricardo.chavez@adine.com.mx", type: "asesor", status: "Activo", created_at: "2026-01-25 15:53:43" },
    { id: 6, email: "ricardo.guillen@adine.com.mx", type: "asesor", status: "Activo", created_at: "2026-01-25 15:53:22" },
    { id: 7, email: "julian.ortiz@adine.com.mx", type: "asesor", status: "Activo", created_at: "2026-01-25 15:53:07" },
    { id: 8, email: "samuel.arias@adine.com.mx", type: "asesor", status: "Activo", created_at: "2026-01-25 15:52:46" },
    { id: 9, email: "ricardo.martinez@adine.com.mx", type: "asesor", status: "Activo", created_at: "2026-01-25 15:52:29" },
    { id: 10, email: "jorge.mejia@adine.com.mx", type: "asesor", status: "Activo", created_at: "2026-01-25 15:52:06" },
    { id: 11, email: "entregas@adine.com.mx", type: "asesor", status: "Activo", created_at: "2026-01-25 15:09:59" },
];

export default function UsersPage() {
    const [searchTerm, setSearchTerm] = useState("");
    const [users, setUsers] = useState<User[]>(initialUsers);

    // Filter users based on search
    const filteredUsers = users.filter((user) =>
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.type.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Attempt to fetch from API if available
    useEffect(() => {
        fetch('/api/users')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data) && data.length > 0) {
                    // Transform API data if needed to match UI model
                    // For now, if API returns data, we could use it. 
                    // But given the "mock" requirement and stability, we stick to mock unless confident.
                    setUsers(data);
                }
            })
            .catch(() => console.log("Using mock data, API not ready or empty"));
    }, []);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold tracking-tight">Usuarios registrados</h2>
            </div>

            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-lg font-medium">Gestión de Usuarios</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center py-4">
                        <Input
                            placeholder="Buscar por correo o tipo..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="max-w-sm"
                        />
                        <div className="ml-auto">
                            {/* Additional controls can go here */}
                        </div>
                    </div>

                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Correo</TableHead>
                                    <TableHead>Tipo</TableHead>
                                    <TableHead>Activo</TableHead>
                                    <TableHead>Creado</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredUsers.length ? (
                                    filteredUsers.map((user) => (
                                        <TableRow key={user.id}>
                                            <TableCell className="font-medium">{user.email}</TableCell>
                                            <TableCell>{user.type}</TableCell>
                                            <TableCell>
                                                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${user.status === 'Activo' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-800'
                                                    }`}>
                                                    {user.status}
                                                </span>
                                            </TableCell>
                                            <TableCell>{user.created_at}</TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <div className="w-[140px]">
                                                        <Select
                                                            value={user.type}
                                                            onValueChange={(value) => {
                                                                const updatedUsers = users.map(u =>
                                                                    u.id === user.id ? { ...u, type: value } : u
                                                                );
                                                                setUsers(updatedUsers);
                                                            }}
                                                        >
                                                            <SelectTrigger>
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="asesor">Asesor</SelectItem>
                                                                <SelectItem value="Administrativo">Administrativo</SelectItem>
                                                                <SelectItem value="Admin">Admin</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                    </div>

                                                    <Button variant="ghost" size="icon" onClick={() => alert(`Edit role for ${user.email}`)}>
                                                        <UserCog className="h-4 w-4" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" className="text-destructive" onClick={() => alert(`Blocking user: ${user.email}`)}>
                                                        <Ban className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center">
                                            No se encontraron resultados.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
