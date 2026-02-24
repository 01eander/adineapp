import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
    LayoutDashboard,
    FolderOpen,
    Activity,
    Users,
    Wrench,
    MessageSquare,
    Database,
    ChevronDown,
    ChevronRight,
    User,
    Ban,
    Tag,
    UserPlus,
    CircleDollarSign,
    Package,
    Calendar,
    Upload,
    Repeat,
    ShieldCheck,
    ShoppingCart,
    FileBarChart
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "Repositorio", path: "/repositorio", icon: FolderOpen },
    { name: "Gerencia", path: "/operaciones", icon: Activity },
    { name: "RH", path: "/rh", icon: Users },
];

export function Sidebar() {
    const [isCatalogosOpen, setIsCatalogosOpen] = useState(false);
    const [isHerramientasOpen, setIsHerramientasOpen] = useState(false);
    const [isRhOpen, setIsRhOpen] = useState(false);
    const [isVacacionesOpen, setIsVacacionesOpen] = useState(false);
    const [isGerenciaOpen, setIsGerenciaOpen] = useState(false);
    const location = useLocation();

    return (
        <aside className="w-64 bg-card border-r border-border h-screen flex flex-col sticky top-0">
            <div className="p-6 border-b border-border">
                <h1 className="text-2xl font-bold text-primary tracking-tight">ADINE Portal</h1>
                <p className="text-xs text-muted-foreground mt-1">Enterprise Management</p>
            </div>

            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                {/* Dashboard (First item) */}
                {navItems.slice(0, 1).map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) =>
                            cn(
                                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200",
                                isActive
                                    ? "bg-primary text-primary-foreground shadow-sm"
                                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                            )
                        }
                    >
                        <item.icon className="w-4 h-4" />
                        {item.name}
                    </NavLink>
                ))}

                {/* Catalogos Menu */}
                <div className="space-y-1">
                    <button
                        onClick={() => setIsCatalogosOpen(!isCatalogosOpen)}
                        className={cn(
                            "flex items-center justify-between w-full gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200 text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                            (location.pathname.startsWith("/catalogos") || isCatalogosOpen) && "text-foreground font-semibold"
                        )}
                    >
                        <div className="flex items-center gap-3">
                            <Database className="w-4 h-4" />
                            Catalogos
                        </div>
                        {isCatalogosOpen ? (
                            <ChevronDown className="w-4 h-4" />
                        ) : (
                            <ChevronRight className="w-4 h-4" />
                        )}
                    </button>

                    {isCatalogosOpen && (
                        <div className="pl-6 space-y-1">
                            <NavLink
                                to="/catalogos/usuarios"
                                className={({ isActive }) =>
                                    cn(
                                        "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                        isActive
                                            ? "bg-primary/10 text-primary"
                                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                    )
                                }
                            >
                                <User className="w-4 h-4" />
                                Usuarios
                            </NavLink>
                            <NavLink
                                to="/catalogos/precios"
                                className={({ isActive }) =>
                                    cn(
                                        "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                        isActive
                                            ? "bg-primary/10 text-primary"
                                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                    )
                                }
                            >
                                <Tag className="w-4 h-4" />
                                Precios Catálogo
                            </NavLink>
                            <NavLink
                                to="/catalogos/precios-estrategicos"
                                className={({ isActive }) =>
                                    cn(
                                        "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                        isActive
                                            ? "bg-primary/10 text-primary"
                                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                    )
                                }
                            >
                                <CircleDollarSign className="w-4 h-4" />
                                Precios Estratégicos
                            </NavLink>
                            <NavLink
                                to="/catalogos/clientes"
                                className={({ isActive }) =>
                                    cn(
                                        "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                        isActive
                                            ? "bg-primary/10 text-primary"
                                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                    )
                                }
                            >
                                <User className="w-4 h-4" />
                                Clientes
                            </NavLink>
                        </div>
                    )}
                </div>

                {/* Cancelaciones */}
                <NavLink
                    to="/cancelaciones"
                    className={({ isActive }) =>
                        cn(
                            "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200 mt-1",
                            isActive
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                        )
                    }
                >
                    <Ban className="w-4 h-4" />
                    Cancelaciones
                </NavLink>

                {/* Rest of items */}
                {navItems.slice(1).map((item) => (
                    item.name === "RH" ? (
                        <div key={item.path} className="space-y-1">
                            <button
                                onClick={() => setIsRhOpen(!isRhOpen)}
                                className={cn(
                                    "flex items-center justify-between w-full gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200 text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                                    (location.pathname.startsWith("/rh") || isRhOpen) && "text-foreground font-semibold"
                                )}
                            >
                                <div className="flex items-center gap-3">
                                    <item.icon className="w-4 h-4" />
                                    {item.name}
                                </div>
                                {isRhOpen ? (
                                    <ChevronDown className="w-4 h-4" />
                                ) : (
                                    <ChevronRight className="w-4 h-4" />
                                )}
                            </button>

                            {isRhOpen && (
                                <div className="pl-6 space-y-1">
                                    <NavLink
                                        to="/rh"
                                        end
                                        className={({ isActive }) =>
                                            cn(
                                                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                                isActive
                                                    ? "bg-primary/10 text-primary"
                                                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                            )
                                        }
                                    >
                                        <LayoutDashboard className="w-4 h-4" />
                                        Dashboard RH
                                    </NavLink>
                                    <NavLink
                                        to="/rh/asistencias"
                                        className={({ isActive }) =>
                                            cn(
                                                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                                isActive
                                                    ? "bg-primary/10 text-primary"
                                                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                            )
                                        }
                                    >
                                        <Activity className="w-4 h-4" />
                                        Asistencias (Reloj)
                                    </NavLink>

                                    {/* Submenu: Vacaciones */}
                                    <div className="pt-1">
                                        <button
                                            onClick={() => setIsVacacionesOpen(!isVacacionesOpen)}
                                            className={cn(
                                                "flex items-center justify-between w-full gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                                (location.pathname.startsWith("/rh/vacaciones") || isVacacionesOpen) ? "text-primary" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                            )}
                                        >
                                            <div className="flex items-center gap-3">
                                                <Calendar className="w-4 h-4" />
                                                Vacaciones
                                            </div>
                                            {isVacacionesOpen ? (
                                                <ChevronDown className="w-3 h-3" />
                                            ) : (
                                                <ChevronRight className="w-3 h-3" />
                                            )}
                                        </button>

                                        {isVacacionesOpen && (
                                            <div className="pl-6 mt-1 space-y-1 border-l-2 border-border/40 ml-2">
                                                <NavLink
                                                    to="/rh/vacaciones"
                                                    end
                                                    className={({ isActive }) =>
                                                        cn(
                                                            "flex items-center gap-3 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200",
                                                            isActive
                                                                ? "text-primary font-bold"
                                                                : "text-muted-foreground hover:text-foreground"
                                                        )
                                                    }
                                                >
                                                    <LayoutDashboard className="w-3 h-3" />
                                                    Panel principal
                                                </NavLink>
                                                <NavLink
                                                    to="/rh/vacaciones/carga"
                                                    className={({ isActive }) =>
                                                        cn(
                                                            "flex items-center gap-3 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200",
                                                            isActive
                                                                ? "text-primary font-bold"
                                                                : "text-muted-foreground hover:text-foreground"
                                                        )
                                                    }
                                                >
                                                    <Upload className="w-3 h-3" />
                                                    Carga masiva
                                                </NavLink>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : item.name === "Gerencia" ? (
                        <div key={item.path} className="space-y-1">
                            <button
                                onClick={() => setIsGerenciaOpen(!isGerenciaOpen)}
                                className={cn(
                                    "flex items-center justify-between w-full gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200 text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                                    (location.pathname.startsWith("/operaciones") || isGerenciaOpen) && "text-foreground font-semibold"
                                )}
                            >
                                <div className="flex items-center gap-3">
                                    <item.icon className="w-4 h-4" />
                                    {item.name}
                                </div>
                                {isGerenciaOpen ? (
                                    <ChevronDown className="w-4 h-4" />
                                ) : (
                                    <ChevronRight className="w-4 h-4" />
                                )}
                            </button>

                            {isGerenciaOpen && (
                                <div className="pl-6 space-y-1">
                                    <NavLink
                                        to="/operaciones"
                                        end
                                        className={({ isActive }) =>
                                            cn(
                                                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                                isActive
                                                    ? "bg-primary/10 text-primary"
                                                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                            )
                                        }
                                    >
                                        <LayoutDashboard className="w-4 h-4" />
                                        Panel Principal
                                    </NavLink>
                                    <NavLink
                                        to="/operaciones/frecuencia"
                                        className={({ isActive }) =>
                                            cn(
                                                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                                isActive
                                                    ? "bg-primary/10 text-primary"
                                                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                            )
                                        }
                                    >
                                        <Repeat className="w-4 h-4" />
                                        Frecuencia
                                    </NavLink>
                                    <NavLink
                                        to="/operaciones/existencia"
                                        className={({ isActive }) =>
                                            cn(
                                                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                                isActive
                                                    ? "bg-primary/10 text-primary"
                                                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                            )
                                        }
                                    >
                                        <Package className="w-4 h-4" />
                                        Existencia
                                    </NavLink>
                                    <NavLink
                                        to="/operaciones/auditoria"
                                        className={({ isActive }) =>
                                            cn(
                                                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                                isActive
                                                    ? "bg-primary/10 text-primary"
                                                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                            )
                                        }
                                    >
                                        <ShieldCheck className="w-4 h-4" />
                                        Auditoría
                                    </NavLink>
                                    <NavLink
                                        to="/operaciones/pedidos"
                                        className={({ isActive }) =>
                                            cn(
                                                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                                isActive
                                                    ? "bg-primary/10 text-primary"
                                                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                            )
                                        }
                                    >
                                        <ShoppingCart className="w-4 h-4" />
                                        Pedidos Abiertos
                                    </NavLink>
                                </div>
                            )}
                        </div>
                    ) : (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                cn(
                                    "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200",
                                    isActive
                                        ? "bg-primary text-primary-foreground shadow-sm"
                                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                )
                            }
                        >
                            <item.icon className="w-4 h-4" />
                            {item.name}
                        </NavLink>
                    )
                ))}

                {/* Herramientas Menu */}
                <div className="space-y-1">
                    <button
                        onClick={() => setIsHerramientasOpen(!isHerramientasOpen)}
                        className={cn(
                            "flex items-center justify-between w-full gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200 text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                            (location.pathname.startsWith("/herramientas") || isHerramientasOpen) && "text-foreground font-semibold"
                        )}
                    >
                        <div className="flex items-center gap-3">
                            <Wrench className="w-4 h-4" />
                            Herramientas
                        </div>
                        {isHerramientasOpen ? (
                            <ChevronDown className="w-4 h-4" />
                        ) : (
                            <ChevronRight className="w-4 h-4" />
                        )}
                    </button>

                    {isHerramientasOpen && (
                        <div className="pl-6 space-y-1">
                            <NavLink
                                to="/herramientas"
                                end
                                className={({ isActive }) =>
                                    cn(
                                        "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                        isActive
                                            ? "bg-primary/10 text-primary"
                                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                    )
                                }
                            >
                                <LayoutDashboard className="w-4 h-4" />
                                Bitacora
                            </NavLink>
                            <NavLink
                                to="/herramientas/registro-clientes"
                                className={({ isActive }) =>
                                    cn(
                                        "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                        isActive
                                            ? "bg-primary/10 text-primary"
                                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                    )
                                }
                            >
                                <UserPlus className="w-4 h-4" />
                                Registro de clientes
                            </NavLink>
                            <NavLink
                                to="/herramientas/prestamo-material"
                                className={({ isActive }) =>
                                    cn(
                                        "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200",
                                        isActive
                                            ? "bg-primary/10 text-primary"
                                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                                    )
                                }
                            >
                                <Package className="w-4 h-4" />
                                Préstamo de material
                            </NavLink>
                        </div>
                    )}
                </div>

                {/* Reportes */}
                <NavLink
                    to="/reportes"
                    className={({ isActive }) =>
                        cn(
                            "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200",
                            isActive
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                        )
                    }
                >
                    <FileBarChart className="w-4 h-4" />
                    Reportes
                </NavLink>

                <div className="my-4 pt-4 border-t border-border">
                    <p className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                        Accesos Rápidos
                    </p>
                    <NavLink
                        to="/chat-alex"
                        className={({ isActive }) =>
                            cn(
                                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200",
                                isActive
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                            )
                        }
                    >
                        <MessageSquare className="w-4 h-4" />
                        Asistente Alex
                    </NavLink>
                </div>
            </nav>

            <div className="p-4 border-t border-border">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                        JD
                    </div>
                    <div>
                        <p className="text-sm font-medium">Juan Doe</p>
                        <p className="text-xs text-muted-foreground">Administrador</p>
                    </div>
                </div>
            </div>
        </aside>
    );
}
