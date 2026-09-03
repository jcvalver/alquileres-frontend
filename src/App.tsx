import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthProvider";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Usuarios from "./pages/Usuarios";
import Departamentos from "./pages/Departamentos";
import Inquilinos from "./pages/Inquilinos";
import Propietarios from "./pages/Propietarios";
import Contratos from "./pages/Contratos";
import Pagos from "./pages/Pagos";
import Reportes from "./pages/Reportes";
import Login from "./pages/Login";
import PrivateRoute from "./components/PrivateRoute";
import RoleRoute from "./components/RoleRoute";
import { Toaster } from "react-hot-toast";

function App() {
  return (
    <>
      <Toaster position="top-right" />
      <AuthProvider>
      <BrowserRouter>
      <Routes>
        {/* Ruta pública */}
        <Route path="/login" element={<Login />} />

        {/* Rutas protegidas */}
        <Route element={<PrivateRoute />}>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="departamentos" element={<Departamentos />} />
            <Route path="contratos" element={<Contratos />} />
            <Route path="pagos" element={<Pagos />} />

            <Route element={<RoleRoute allowedRoles={["admin"]} />}>
              <Route path="usuarios" element={<Usuarios />} />
              <Route path="propietarios" element={<Propietarios />} />
            </Route>

            <Route element={<RoleRoute allowedRoles={["admin", "propietario"]} />}>
              <Route path="inquilinos" element={<Inquilinos />} />
              <Route path="reportes" element={<Reportes />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
    </AuthProvider>
    </>


   
  );
}

export default App;
