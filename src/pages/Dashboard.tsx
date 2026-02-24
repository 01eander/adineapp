import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Users, CreditCard, Activity } from "lucide-react";
import { OverviewChart } from "@/components/features/OverviewChart";
import { TrendChart } from "@/components/features/TrendChart";

export default function Dashboard() {
    return (
        <div className="space-y-6">
            <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card className="hover:scale-105 transition-transform duration-200">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Facturación Global
                        </CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">$124,500.00</div>
                        <p className="text-xs text-muted-foreground">
                            +12.5% vs presupuesto
                        </p>
                    </CardContent>
                </Card>
                <Card className="hover:scale-105 transition-transform duration-200">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Capital Humano
                        </CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">48 / 50</div>
                        <p className="text-xs text-muted-foreground">
                            100% Asistencia a tiempo
                        </p>
                    </CardContent>
                </Card>
                <Card className="hover:scale-105 transition-transform duration-200">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Logística: Tránsito</CardTitle>
                        <CreditCard className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">12 Pedidos</div>
                        <p className="text-xs text-muted-foreground">
                            4 rutas activas hoy
                        </p>
                    </CardContent>
                </Card>
                <Card className="hover:scale-105 transition-transform duration-200">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Soporte TI
                        </CardTitle>
                        <Activity className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">3 Tickets</div>
                        <p className="text-xs text-muted-foreground">
                            Tiempo resp: 1.5 hrs
                        </p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <Card className="col-span-4 hover:scale-[1.02] transition-transform duration-200">
                    <CardHeader>
                        <CardTitle>Proyección de Ventas vs Real</CardTitle>
                    </CardHeader>
                    <CardContent className="pl-2">
                        <OverviewChart />
                    </CardContent>
                </Card>
                <Card className="col-span-3 hover:scale-[1.02] transition-transform duration-200">
                    <CardHeader>
                        <CardTitle>Tráfico de Almacén (IN/OUT)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <TrendChart />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
