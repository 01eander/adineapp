import { useState, useEffect } from "react";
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
import { Textarea } from "./ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "./ui/select";
import type { BitacoraEntry } from "@/pages/Bitacora";

const formSchema = z.object({
    actividad: z.string().min(5, "La actividad debe tener al menos 5 caracteres"),
    responsable: z.string().min(2, "Debes ingresar un responsable"),
    fecha_inicio: z.string().optional().or(z.literal("")),
    fecha_termino: z.string().optional().or(z.literal("")),
    estatus: z.enum(["en_progreso", "finalizada", "no_realizada"]),
    prioridad: z.enum(["A", "B", "C", "D"]),
    observaciones: z.string().optional().or(z.literal("")),
});

type FormValues = z.infer<typeof formSchema>;

interface BitacoraDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    entryToEdit: BitacoraEntry | null;
    onSaved: () => void;
}

export function BitacoraDialog({
    open,
    onOpenChange,
    entryToEdit,
    onSaved,
}: BitacoraDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            actividad: "",
            responsable: "",
            fecha_inicio: "",
            fecha_termino: "",
            estatus: "en_progreso",
            prioridad: "B",
            observaciones: "",
        },
    });

    useEffect(() => {
        if (open) {
            if (entryToEdit) {
                // Parse date formatting to HTML native format 'YYYY-MM-DD'
                const formatDate = (dateString: string | null) => {
                    if (!dateString) return "";
                    // Remove time part safely from ISO
                    return dateString.split("T")[0];
                };

                form.reset({
                    actividad: entryToEdit.actividad,
                    responsable: entryToEdit.responsable,
                    fecha_inicio: formatDate(entryToEdit.fecha_inicio),
                    fecha_termino: formatDate(entryToEdit.fecha_termino),
                    estatus: entryToEdit.estatus,
                    prioridad: entryToEdit.prioridad,
                    observaciones: entryToEdit.observaciones || "",
                });
            } else {
                form.reset({
                    actividad: "",
                    responsable: "",
                    fecha_inicio: "",
                    fecha_termino: "",
                    estatus: "en_progreso",
                    prioridad: "B",
                    observaciones: "",
                });
            }
            setErrorMsg("");
        }
    }, [open, entryToEdit, form]);

    const onSubmit = async (values: FormValues) => {
        setIsSubmitting(true);
        setErrorMsg("");

        // Replace empty strings with null for backend insertion
        const payload = {
            ...values,
            fecha_inicio: values.fecha_inicio ? values.fecha_inicio : null,
            fecha_termino: values.fecha_termino ? values.fecha_termino : null,
            observaciones: values.observaciones ? values.observaciones : null,
            id_usuario: 1, // Mocked to User ID 1 (Juan Doe Admin) since auth isn't wired yet.
        };

        try {
            const url = entryToEdit
                ? `http://localhost:3001/api/bitacora/${entryToEdit.id}`
                : "http://localhost:3001/api/bitacora";

            const method = entryToEdit ? "PUT" : "POST";

            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || "Error al guardar la tarea");
            }

            onSaved();
            onOpenChange(false);
        } catch (error: any) {
            console.error("Error saving task:", error);
            setErrorMsg(error.message || "Ocurrió un error inesperado al guardar la tarea.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[600px] overflow-y-auto max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle>{entryToEdit ? "Editar Tarea" : "Nueva Tarea"}</DialogTitle>
                    <DialogDescription>
                        Ingrese los detalles de la actividad en la bitácora.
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
                            name="actividad"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Actividad / Descripción*</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Detalla la actividad a realizar..."
                                            className="min-h-[100px] resize-y"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="responsable"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Responsable*</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Nombre del empleado o equipo" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="fecha_inicio"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Fecha de Inicio</FormLabel>
                                        <FormControl>
                                            <Input type="date" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="fecha_termino"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Fecha de Término</FormLabel>
                                        <FormControl>
                                            <Input type="date" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="prioridad"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Prioridad*</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Seleccione" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="A">A - Muy Alta</SelectItem>
                                                <SelectItem value="B">B - Alta</SelectItem>
                                                <SelectItem value="C">C - Media</SelectItem>
                                                <SelectItem value="D">D - Baja</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="estatus"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Estatus*</FormLabel>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Seleccione" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="en_progreso">En Progreso</SelectItem>
                                                <SelectItem value="finalizada">Finalizada</SelectItem>
                                                <SelectItem value="no_realizada">No Realizada</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="observaciones"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Observaciones Extras</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Notas adicionales (opcional)..."
                                            className="min-h-[60px]"
                                            {...field}
                                        />
                                    </FormControl>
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
                                Guardar Tarea
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
