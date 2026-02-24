import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

export type UserRole = "normal" | "manager";

interface UserData {
    id: number;
    nombre: string;
    email: string;
    rol: UserRole;
}

interface UserContextType {
    currentUser: UserData;
    setCurrentUser: (user: UserData) => void;
    // Helper para verificar rol rápido
    isManager: boolean;
}

// Usuarios de prueba estáticos para el "Switch"
export const MOCK_USERS: Record<UserRole, UserData> = {
    normal: {
        id: 5, // Un ID cualquiera de un empleado normal
        nombre: "Ejemplo Empleado",
        email: "empleado@adine.mx",
        rol: "normal"
    },
    manager: {
        id: 1, // ID de Super Admin/Gerente
        nombre: "Juan Doe (Gerente)",
        email: "gerencia@adine.mx",
        rol: "manager"
    }
};

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
    // Por defecto iniciamos siendo Manager para no romper flujos anteriores
    const [currentUser, setCurrentUser] = useState<UserData>(MOCK_USERS.manager);

    return (
        <UserContext.Provider value={{
            currentUser,
            setCurrentUser,
            isManager: currentUser.rol === "manager"
        }}>
            {children}
        </UserContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(UserContext);
    if (!context) {
        throw new Error("useAuth debe ser usado dentro de un UserProvider");
    }
    return context;
}
