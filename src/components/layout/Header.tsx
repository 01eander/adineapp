import { Bell, Search, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/mode-toggle";
import { useAuth, MOCK_USERS } from "@/contexts/UserContext";
import type { UserRole } from "@/contexts/UserContext";
import { UserCircle } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Header() {
    const { currentUser, setCurrentUser } = useAuth();

    return (
        <header className="h-16 px-6 bg-card border-b border-border flex items-center justify-between sticky top-0 z-10">
            <div className="flex items-center gap-4">
                {/* Mobile menu trigger could go here */}
                <Button variant="ghost" size="icon" className="md:hidden">
                    <Menu className="w-5 h-5" />
                </Button>
                <div className="relative hidden md:block">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <input
                        type="text"
                        placeholder="Buscar..."
                        className="pl-9 pr-4 h-9 w-64 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    />
                </div>
            </div>

            <div className="flex items-center gap-3">

                {/* Simulated User Selector */}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="gap-2 border-dashed border-primary/50 bg-primary/5 hover:bg-primary/10 transition-colors">
                            <UserCircle className="w-4 h-4 text-primary" />
                            <span className="max-w-[120px] truncate text-xs font-medium">
                                {currentUser.nombre}
                            </span>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuLabel className="text-xs">Simular Usuario Activo</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuRadioGroup
                            value={currentUser.rol}
                            onValueChange={(val) => setCurrentUser(MOCK_USERS[val as UserRole])}
                        >
                            <DropdownMenuRadioItem value="normal" className="text-sm cursor-pointer">
                                <div>
                                    <p className="font-medium">Empleado Normal</p>
                                    <p className="text-xs text-muted-foreground">Solo ve sus registros</p>
                                </div>
                            </DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="manager" className="text-sm cursor-pointer">
                                <div>
                                    <p className="font-medium text-primary">Gerente / Admin</p>
                                    <p className="text-xs text-muted-foreground">Autoriza y ve todo</p>
                                </div>
                            </DropdownMenuRadioItem>
                        </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                </DropdownMenu>

                <ModeToggle />
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="w-5 h-5" />
                    <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-destructive animate-pulse" />
                </Button>
            </div>
        </header>
    );
}
