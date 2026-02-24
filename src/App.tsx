import { Routes, Route, Navigate } from "react-router-dom";
import { MainLayout } from "./layouts/MainLayout";
import Dashboard from "./pages/Dashboard";
import Repositorio from "./pages/Repositorio";
import RepositorioFolder from "./pages/RepositorioFolder";
import Operations from "./pages/Operations";
import HR from "./pages/HR";
import GerenciaPanel from "./pages/gerencia/GerenciaPanel";
import GerenciaFrecuencia from "./pages/gerencia/GerenciaFrecuencia";
import GerenciaExistencia from "./pages/gerencia/GerenciaExistencia";
import GerenciaAuditoria from "./pages/gerencia/GerenciaAuditoria";
import GerenciaPedidos from "./pages/gerencia/GerenciaPedidos";
import Asistencias from "./pages/rh/Asistencias";
import VacacionesPanel from "./pages/rh/VacacionesPanel";
import VacacionesCarga from "./pages/rh/VacacionesCarga";
import ChatAlex from "./pages/ChatAlex";
import Reportes from "./pages/Reportes";
import Clientes from "./pages/Clientes";
import Bitacora from "./pages/Bitacora";
import Cancelaciones from "./pages/Cancelaciones";
import CancelacionesForm from "./pages/CancelacionesForm";
import CancelacionDetail from "./pages/CancelacionDetail";
import UsersPage from "./pages/Users";
import CatalogosPrecios from "./pages/CatalogosPrecios";
import CatalogosPreciosEstrategicos from "./pages/CatalogosPreciosEstrategicos";
import RegistroClientes from "./pages/RegistroClientes";
import PrestamoMaterial from "./pages/PrestamoMaterial";
import PrestamoMaterialForm from "./pages/PrestamoMaterialForm";
import PrestamoMaterialDetail from "./pages/PrestamoMaterialDetail";

function App() {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        {/* Dashboard and Core Modules */}
        <Route index element={<Dashboard />} />
        <Route path="repositorio" element={<Repositorio />} />
        <Route path="repositorio/:id" element={<RepositorioFolder />} />
        <Route path="operaciones" element={<GerenciaPanel />} />
        <Route path="operaciones/frecuencia" element={<GerenciaFrecuencia />} />
        <Route path="operaciones/existencia" element={<GerenciaExistencia />} />
        <Route path="operaciones/auditoria" element={<GerenciaAuditoria />} />
        <Route path="operaciones/pedidos" element={<GerenciaPedidos />} />
        <Route path="rh" element={<HR />} />
        <Route path="rh/asistencias" element={<Asistencias />} />
        <Route path="rh/vacaciones" element={<VacacionesPanel />} />
        <Route path="rh/vacaciones/carga" element={<VacacionesCarga />} />

        {/* Herramientas Menu */}
        <Route path="herramientas" element={<Bitacora />} />
        <Route path="herramientas/registro-clientes" element={<RegistroClientes />} />
        <Route path="herramientas/prestamo-material" element={<PrestamoMaterial />} />
        <Route path="herramientas/prestamo-material/nuevo" element={<PrestamoMaterialForm />} />
        <Route path="herramientas/prestamo-material/:id" element={<PrestamoMaterialDetail />} />
        <Route path="herramientas/prestamo-material/edit/:id" element={<PrestamoMaterialDetail />} />

        {/* Cancelaciones */}
        <Route path="cancelaciones" element={<Cancelaciones />} />
        <Route path="cancelaciones/nueva" element={<CancelacionesForm />} />
        <Route path="cancelaciones/:id" element={<CancelacionDetail />} />

        {/* Catalogos */}
        <Route path="catalogos/usuarios" element={<UsersPage />} />
        <Route path="catalogos/precios" element={<CatalogosPrecios />} />
        <Route path="catalogos/precios-estrategicos" element={<CatalogosPreciosEstrategicos />} />
        <Route path="catalogos/clientes" element={<Clientes />} />
        {/* Chat Alex AI */}
        <Route path="chat-alex" element={<ChatAlex />} />

        {/* Reportes SAP */}
        <Route path="reportes" element={<Reportes />} />

        {/* Fallback to Dashboard */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
