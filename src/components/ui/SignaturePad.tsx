import { useRef, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Eraser, Check } from "lucide-react";

interface SignaturePadProps {
    onSave: (base64Image: string) => void;
    onCancel: () => void;
}

export function SignaturePad({ onSave, onCancel }: SignaturePadProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [isEmpty, setIsEmpty] = useState(true);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        // Configuration to make the canvas looking high DPI
        const context = canvas.getContext("2d");
        if (context) {
            context.lineWidth = 3;
            context.lineCap = "round";
            context.lineJoin = "round";
            context.strokeStyle = "#172554"; // Dark blue

            // White background to avoid black background on PNG transparent save
            context.fillStyle = "white";
            context.fillRect(0, 0, canvas.width, canvas.height);
        }
    }, []);

    const getCoordinates = (event: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent) => {
        const canvas = canvasRef.current;
        if (!canvas) return null;

        const rect = canvas.getBoundingClientRect();
        let clientX = 0;
        let clientY = 0;

        if ('touches' in event) {
            clientX = event.touches[0].clientX;
            clientY = event.touches[0].clientY;
        } else {
            clientX = (event as React.MouseEvent).clientX;
            clientY = (event as React.MouseEvent).clientY;
        }

        return {
            x: clientX - rect.left,
            y: clientY - rect.top
        };
    };

    const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
        e.preventDefault();
        const coords = getCoordinates(e);
        if (!coords) return;

        const context = canvasRef.current?.getContext("2d");
        if (context) {
            context.beginPath();
            context.moveTo(coords.x, coords.y);
            setIsDrawing(true);
            setIsEmpty(false);
        }
    };

    const draw = (e: React.MouseEvent | React.TouchEvent) => {
        e.preventDefault();
        if (!isDrawing) return;

        const coords = getCoordinates(e);
        if (!coords) return;

        const context = canvasRef.current?.getContext("2d");
        if (context) {
            context.lineTo(coords.x, coords.y);
            context.stroke();
        }
    };

    const stopDrawing = () => {
        if (!isDrawing) return;
        const context = canvasRef.current?.getContext("2d");
        if (context) {
            context.closePath();
            setIsDrawing(false);
        }
    };

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext("2d");
        if (context) {
            context.fillStyle = "white";
            context.fillRect(0, 0, canvas.width, canvas.height);
            setIsEmpty(true);
        }
    };

    const handleSave = () => {
        const canvas = canvasRef.current;
        if (!canvas || isEmpty) return;
        const dataUrl = canvas.toDataURL("image/png");
        onSave(dataUrl);
    };

    return (
        <div className="w-full h-full flex flex-col items-center">
            <div className="w-full relative rounded-md overflow-hidden bg-white border-2 border-dashed border-slate-300 touch-none">
                <canvas
                    ref={canvasRef}
                    width={400}
                    height={200}
                    className="w-full cursor-crosshair h-full max-h-[250px] object-contain aspect-[2/1] cursor-pointer"
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                />
                {isEmpty && (
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-muted-foreground/40 font-medium italic">
                        Realice su firma aquí
                    </div>
                )}
            </div>

            <div className="flex gap-4 w-full justify-between mt-4">
                <Button variant="outline" type="button" onClick={clearCanvas} disabled={isEmpty} className="gap-2">
                    <Eraser className="w-4 h-4" /> Limpiar
                </Button>
                <div className="space-x-3">
                    <Button variant="ghost" type="button" onClick={onCancel}>
                        Cancelar
                    </Button>
                    <Button type="button" onClick={handleSave} disabled={isEmpty} className="gap-2">
                        <Check className="w-4 h-4" /> Guardar Firma
                    </Button>
                </div>
            </div>
        </div>
    );
}
