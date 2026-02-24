import { useState } from "react";
import { MessageSquare, X, Send, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AlexChat() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { role: "assistant", text: "Hola, soy Alex. ¿En qué puedo ayudarte hoy con SAP HANA?" }
    ]);
    const [inputValue, setInputValue] = useState("");

    const toggleChat = () => setIsOpen(!isOpen);

    const handleSend = () => {
        if (!inputValue.trim()) return;

        setMessages([...messages, { role: "user", text: inputValue }]);
        setInputValue("");

        // Simulate response
        setTimeout(() => {
            setMessages(prev => [...prev, { role: "assistant", text: "Entendido. Estoy consultando la base de datos..." }]);
        }, 1000);
    };

    return (
        <>
            <div
                className={cn(
                    "fixed bottom-6 right-6 z-50 transition-all duration-300 transform",
                    isOpen ? "scale-0 opacity-0 pointer-events-none" : "scale-100 opacity-100"
                )}
            >
                <Button
                    onClick={toggleChat}
                    size="icon"
                    className="h-14 w-14 rounded-full shadow-lg bg-primary hover:bg-primary/90 transition-all hover:scale-105"
                >
                    <MessageSquare className="h-7 w-7" />
                </Button>
            </div>

            <div
                className={cn(
                    "fixed bottom-6 right-6 z-50 w-80 md:w-96 bg-card border border-border rounded-xl shadow-2xl overflow-hidden transition-all duration-300 flex flex-col",
                    isOpen ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0 pointer-events-none",
                    "h-[500px]"
                )}
            >
                <div className="bg-primary p-4 flex items-center justify-between text-primary-foreground">
                    <div className="flex items-center gap-2">
                        <Bot className="h-5 w-5" />
                        <span className="font-semibold">Asistente Alex</span>
                    </div>
                    <Button variant="ghost" size="icon" onClick={toggleChat} className="h-8 w-8 hover:bg-primary-foreground/20 text-primary-foreground">
                        <X className="h-4 w-4" />
                    </Button>
                </div>

                <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-muted/10">
                    {messages.map((msg, idx) => (
                        <div
                            key={idx}
                            className={cn(
                                "max-w-[80%] rounded-lg p-3 text-sm",
                                msg.role === "assistant"
                                    ? "bg-secondary text-secondary-foreground self-start rounded-tl-none mr-auto"
                                    : "bg-primary text-primary-foreground self-end rounded-tr-none ml-auto"
                            )}
                        >
                            {msg.text}
                        </div>
                    ))}
                </div>

                <div className="p-3 border-t border-border bg-background flex gap-2">
                    <input
                        className="flex-1 bg-transparent border-none focus:outline-none text-sm px-2"
                        placeholder="Escribe tu consulta..."
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    />
                    <Button size="icon" onClick={handleSend} disabled={!inputValue.trim()} className="h-8 w-8">
                        <Send className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </>
    );
}
