import { Outlet } from "react-router-dom";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { AlexChat } from "@/components/features/AlexChat";

export function MainLayout() {
    return (
        <div className="flex h-screen bg-background text-foreground overflow-hidden font-sans antialiased">
            <Sidebar />
            <div className="flex-1 flex flex-col overflow-hidden">
                <Header />
                <main className="flex-1 overflow-auto p-6 relative">
                    <Outlet />
                    <footer className="mt-auto py-6 text-left text-xs text-muted-foreground w-full border-t border-border/40">
                        <p>Desarrollado por: <span className="font-semibold text-primary">Red Systems</span> &copy; 2026</p>
                    </footer>
                    <AlexChat />
                </main>
            </div>
        </div>
    );
}
