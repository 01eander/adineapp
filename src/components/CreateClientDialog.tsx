import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "./ui/dialog";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "./ui/form";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "./ui/select";

const formSchema = z.object({
    nombre: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
    tipo_persona: z.enum(["fisica", "moral"] as const),
    rfc: z.string().optional().or(z.literal("")),
    telefono: z.string().optional().or(z.literal("")),
    gerente_correo: z.string().email("Correo inválido").optional().or(z.literal("")),
    vendedor_asignado: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface Vendedor {
    id: number;
    nombre: string;
    tipo: string;
}

interface CreateClientDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    vendedores: Vendedor[];
    onClientCreated: () => void;
}

export function CreateClientDialog({
    open,
    onOpenChange,
    vendedores,
    onClientCreated,
}: CreateClientDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            nombre: "",
            tipo_persona: undefined,
            rfc: "",
            telefono: "",
            gerente_correo: "",
            vendedor_asignado: "none",
        },
    });

    const onSubmit = async (values: FormValues) => {
        setIsSubmitting(true);
        setErrorMsg("");

        // Prepare payload correctly formatting values
        const payload = {
            ...values,
            vendedor_asignado: values.vendedor_asignado === "none" ? null : values.vendedor_asignado
        };

        try {
            const response = await fetch("http://localhost:3001/api/clientes", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || "Error al guardar el cliente");
            }

            form.reset();
            onClientCreated();
            onOpenChange(false);
        } catch (error: any) {
            console.error("Error creating client:", error);
            setErrorMsg(error.message || "Ocurrió un error inesperado al crear el cliente.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Nuevo Cliente</DialogTitle>
                    <DialogDescription>
                        Ingresa los datos del nuevo cliente. Haz clic en guardar cuando termines.
                    </DialogDescription>
                </DialogHeader>

                {errorMsg && (
                    <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md text-destructive text-sm font-medium">
                        {errorMsg}
                    </div>
                )}

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="nombre"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nombre o Razón Social</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Ej. Empresa SA de CV" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="tipo_persona"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Tipo de Persona</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Seleccione" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="fisica">Física</SelectItem>
                                                <SelectItem value="moral">Moral</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="rfc"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>RFC (Opcional)</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Ej. ABC123456T1" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="telefono"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Teléfono (Opcional)</FormLabel>
                                        <FormControl>
                                            <Input placeholder="10 dígitos" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="gerente_correo"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Correo (Opcional)</FormLabel>
                                        <FormControl>
                                            <Input type="email" placeholder="correo@empresa.com" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="vendedor_asignado"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Vendedor Asignado (Opcional)</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Sin Asignar" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="none">-- Sin Asignar --</SelectItem>
                                            {vendedores.map((v) => (
                                                <SelectItem key={v.id} value={v.id.toString()}>
                                                    {v.nombre} ({v.tipo})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="flex justify-end gap-3 pt-4 border-t border-border">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                                disabled={isSubmitting}
                            >
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Guardar Cliente
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
