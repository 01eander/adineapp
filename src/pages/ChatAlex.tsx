import { useState, useRef, useEffect } from "react";
import {
    Send,
    Bot,
    User,
    Loader2,
    Filter,
    ChevronDown,
    ChevronUp,
    AlertTriangle,
    Sparkles,
    WifiOff,
    Clock,
    Table2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import dayjs from "dayjs";

interface ChatMessage {
    id: number;
    role: 'user' | 'alex' | 'system';
    content: string;
    timestamp: string;
    data?: any; // Tables, charts, etc. from Alex
    status?: string; // OFFLINE, TIMEOUT, ERROR
}

export default function ChatAlex() {

    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: 0,
            role: 'alex',
            content: '¡Hola! Soy **Alex**, tu asistente de inteligencia comercial. Puedo consultar datos de ventas, inventarios y facturación directamente de SAP HANA. Escribe tu pregunta en español natural.\n\nEjemplos:\n- "¿Cuánto vendimos de WAGO en enero?"\n- "Top 10 clientes por facturación este año"\n- "¿Qué productos tienen stock 0 en el almacén QRO?"',
            timestamp: dayjs().format('HH:mm'),
        }
    ]);

    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Filters State
    const [fechaDesde, setFechaDesde] = useState("");
    const [fechaHasta, setFechaHasta] = useState("");
    const [marca, setMarca] = useState("");
    const [cliente, setCliente] = useState("");
    const [asesor, setAsesor] = useState("");
    const [almacen, setAlmacen] = useState("");
    const [folio, setFolio] = useState("");
    const [codigoArt, setCodigoArt] = useState("");
    const [estatus, setEstatus] = useState("todos");
    const [soloStock, setSoloStock] = useState(false);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => { scrollToBottom(); }, [messages]);

    const handleSend = async () => {
        const pregunta = input.trim();
        if (!pregunta || isLoading) return;

        const userMsg: ChatMessage = {
            id: Date.now(),
            role: 'user',
            content: pregunta,
            timestamp: dayjs().format('HH:mm')
        };

        setMessages(prev => [...prev, userMsg]);
        setInput("");
        setIsLoading(true);

        try {
            const res = await fetch("http://localhost:3001/api/alex/ask", {
                method: "POST",
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    pregunta,
                    fecha_desde: fechaDesde || undefined,
                    fecha_hasta: fechaHasta || undefined,
                    marca: marca || undefined,
                    cliente: cliente || undefined,
                    asesor: asesor || undefined,
                    almacen: almacen || undefined,
                    folio: folio || undefined,
                    codigo_articulo: codigoArt || undefined,
                    estatus: estatus !== 'todos' ? estatus : undefined,
                    solo_stock: soloStock || undefined
                })
            });

            const data = await res.json();

            if (!res.ok) {
                const alexMsg: ChatMessage = {
                    id: Date.now() + 1,
                    role: 'system',
                    content: data.error || 'Error desconocido al contactar a Alex.',
                    timestamp: dayjs().format('HH:mm'),
                    status: data.alex_status || 'ERROR'
                };
                setMessages(prev => [...prev, alexMsg]);
            } else {
                // Parse Alex response
                const responseText = data.response?.answer || data.response?.text || data.response?.message || JSON.stringify(data.response, null, 2);
                const responseData = data.response?.data || data.response?.table || data.response?.rows || null;

                const alexMsg: ChatMessage = {
                    id: Date.now() + 1,
                    role: 'alex',
                    content: responseText,
                    timestamp: dayjs().format('HH:mm'),
                    data: responseData
                };
                setMessages(prev => [...prev, alexMsg]);
            }
        } catch (err: any) {
            const sysMsg: ChatMessage = {
                id: Date.now() + 1,
                role: 'system',
                content: 'No se pudo conectar con el servidor. Verifica que el backend esté corriendo.',
                timestamp: dayjs().format('HH:mm'),
                status: 'OFFLINE'
            };
            setMessages(prev => [...prev, sysMsg]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const activeFiltersCount = [fechaDesde, fechaHasta, marca, cliente, asesor, almacen, folio, codigoArt, estatus !== 'todos' ? estatus : '', soloStock ? 'y' : ''].filter(Boolean).length;

    const renderMessage = (msg: ChatMessage) => {
        if (msg.role === 'system') {
            return (
                <div key={msg.id} className="flex justify-center my-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="bg-amber-500/10 border border-amber-500/20 text-amber-600 px-4 py-3 rounded-xl text-sm max-w-lg flex items-start gap-3 shadow-sm">
                        {msg.status === 'OFFLINE' ? <WifiOff className="w-5 h-5 mt-0.5 shrink-0" /> :
                            msg.status === 'TIMEOUT' ? <Clock className="w-5 h-5 mt-0.5 shrink-0" /> :
                                <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />}
                        <div>
                            <p className="font-bold text-xs uppercase tracking-wider mb-1">
                                {msg.status === 'OFFLINE' ? 'Alex está fuera de línea' : msg.status === 'TIMEOUT' ? 'Tiempo de Espera Agotado' : 'Error del Sistema'}
                            </p>
                            <p className="text-xs">{msg.content}</p>
                        </div>
                    </div>
                </div>
            );
        }

        const isAlex = msg.role === 'alex';

        return (
            <div key={msg.id} className={`flex ${isAlex ? 'justify-start' : 'justify-end'} my-2 animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                <div className={`flex gap-3 max-w-[85%] ${isAlex ? '' : 'flex-row-reverse'}`}>
                    {/* Avatar */}
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 shadow-sm ${isAlex ? 'bg-gradient-to-br from-violet-500 to-indigo-600 text-white' : 'bg-primary/10 text-primary'}`}>
                        {isAlex ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                    </div>

                    {/* Bubble */}
                    <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${isAlex ? 'bg-card border border-border rounded-tl-sm' : 'bg-primary text-primary-foreground rounded-tr-sm'}`}>
                        {/* Render markdown-like bold */}
                        <div className="whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: msg.content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />

                        {/* Data Table Rendering */}
                        {msg.data && Array.isArray(msg.data) && msg.data.length > 0 && (
                            <div className="mt-3 border border-border rounded-lg overflow-x-auto bg-muted/20">
                                <div className="flex items-center gap-2 px-3 py-2 border-b border-border bg-muted/40">
                                    <Table2 className="w-3.5 h-3.5 text-primary" />
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{msg.data.length} resultados</span>
                                </div>
                                <table className="w-full text-xs">
                                    <thead>
                                        <tr className="border-b border-border">
                                            {Object.keys(msg.data[0]).map(key => (
                                                <th key={key} className="px-3 py-2 text-left font-bold text-muted-foreground uppercase tracking-wider">{key}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {msg.data.slice(0, 20).map((row: any, i: number) => (
                                            <tr key={i} className="border-b border-border/50 hover:bg-muted/30">
                                                {Object.values(row).map((val: any, j: number) => (
                                                    <td key={j} className="px-3 py-1.5 whitespace-nowrap">{String(val)}</td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <span className={`block text-[10px] mt-2 ${isAlex ? 'text-muted-foreground' : 'text-primary-foreground/60'}`}>{msg.timestamp}</span>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="flex flex-col h-[calc(100vh-120px)] animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex justify-between items-center pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-violet-500/20">
                        <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold tracking-tight">Asistente Alex</h2>
                        <p className="text-xs text-muted-foreground">Motor de consultas SAP HANA con Inteligencia Artificial</p>
                    </div>
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowFilters(!showFilters)}
                    className={`relative ${activeFiltersCount > 0 ? 'border-primary text-primary' : ''}`}
                >
                    <Filter className="w-4 h-4 mr-2" />
                    Filtros
                    {activeFiltersCount > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center">{activeFiltersCount}</span>
                    )}
                    {showFilters ? <ChevronUp className="w-3 h-3 ml-1.5" /> : <ChevronDown className="w-3 h-3 ml-1.5" />}
                </Button>
            </div>

            {/* Collapsible Filters */}
            {showFilters && (
                <div className="border-b border-border bg-muted/20 p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 animate-in slide-in-from-top-2 duration-200">
                    <div>
                        <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block mb-1">Desde</label>
                        <input type="date" className="w-full px-2 py-1.5 bg-background border border-input rounded-md text-xs focus:ring-1 focus:ring-primary" value={fechaDesde} onChange={e => setFechaDesde(e.target.value)} />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block mb-1">Hasta</label>
                        <input type="date" className="w-full px-2 py-1.5 bg-background border border-input rounded-md text-xs focus:ring-1 focus:ring-primary" value={fechaHasta} onChange={e => setFechaHasta(e.target.value)} />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block mb-1">Marca</label>
                        <input type="text" placeholder="WAGO, SMC..." className="w-full px-2 py-1.5 bg-background border border-input rounded-md text-xs focus:ring-1 focus:ring-primary" value={marca} onChange={e => setMarca(e.target.value)} />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block mb-1">Cliente</label>
                        <input type="text" placeholder="Nombre..." className="w-full px-2 py-1.5 bg-background border border-input rounded-md text-xs focus:ring-1 focus:ring-primary" value={cliente} onChange={e => setCliente(e.target.value)} />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block mb-1">Asesor</label>
                        <input type="text" placeholder="Nombre..." className="w-full px-2 py-1.5 bg-background border border-input rounded-md text-xs focus:ring-1 focus:ring-primary" value={asesor} onChange={e => setAsesor(e.target.value)} />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block mb-1">Almacén</label>
                        <input type="text" placeholder="QRO, CDMX..." className="w-full px-2 py-1.5 bg-background border border-input rounded-md text-xs focus:ring-1 focus:ring-primary" value={almacen} onChange={e => setAlmacen(e.target.value)} />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block mb-1">Folio</label>
                        <input type="text" placeholder="No. Doc..." className="w-full px-2 py-1.5 bg-background border border-input rounded-md text-xs focus:ring-1 focus:ring-primary" value={folio} onChange={e => setFolio(e.target.value)} />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block mb-1">Cód. Artículo</label>
                        <input type="text" placeholder="ItemCode..." className="w-full px-2 py-1.5 bg-background border border-input rounded-md text-xs focus:ring-1 focus:ring-primary" value={codigoArt} onChange={e => setCodigoArt(e.target.value)} />
                    </div>
                    <div>
                        <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block mb-1">Estatus</label>
                        <select className="w-full px-2 py-1.5 bg-background border border-input rounded-md text-xs focus:ring-1 focus:ring-primary" value={estatus} onChange={e => setEstatus(e.target.value)}>
                            <option value="todos">Todos</option>
                            <option value="vigentes">Vigentes</option>
                            <option value="cancelados">Cancelados</option>
                        </select>
                    </div>
                    <div className="flex items-end">
                        <label className="flex items-center gap-2 cursor-pointer px-2 py-1.5 border border-input rounded-md bg-background hover:bg-muted/50 transition-colors w-full">
                            <input type="checkbox" checked={soloStock} onChange={e => setSoloStock(e.target.checked)} className="w-3.5 h-3.5 accent-primary" />
                            <span className="text-xs font-medium">Solo con stock</span>
                        </label>
                    </div>
                </div>
            )}

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto px-2 py-4 space-y-1">
                {messages.map(renderMessage)}

                {isLoading && (
                    <div className="flex justify-start my-2 animate-in fade-in duration-300">
                        <div className="flex gap-3 max-w-[85%]">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 shadow-sm bg-gradient-to-br from-violet-500 to-indigo-600 text-white">
                                <Bot className="w-4 h-4" />
                            </div>
                            <div className="rounded-2xl rounded-tl-sm px-4 py-3 bg-card border border-border shadow-sm">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <Loader2 className="w-4 h-4 animate-spin text-violet-500" />
                                    <span className="animate-pulse">Alex está consultando SAP HANA...</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <div className="border-t border-border pt-4 pb-2">
                <div className="flex gap-3 items-end">
                    <div className="flex-1 relative">
                        <textarea
                            className="w-full px-4 py-3 bg-card border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none min-h-[48px] max-h-[120px] pr-12"
                            placeholder="Hazle una pregunta a Alex sobre ventas, inventario o facturación..."
                            rows={1}
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            disabled={isLoading}
                        />
                    </div>
                    <Button
                        onClick={handleSend}
                        disabled={isLoading || !input.trim()}
                        className="h-12 w-12 rounded-xl shadow-md bg-gradient-to-br from-violet-500 to-indigo-600 hover:from-violet-600 hover:to-indigo-700 p-0"
                    >
                        <Send className="w-5 h-5" />
                    </Button>
                </div>
                <p className="text-[10px] text-muted-foreground text-center mt-2">
                    Alex utiliza IA generativa conectada a SAP HANA. Las respuestas pueden variar. Verifica datos críticos.
                </p>
            </div>
        </div>
    );
}
