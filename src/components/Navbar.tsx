import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { clearAuth } from "../lib/auth";

export default function Navbar() {
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = () => {
    if (loggingOut) return;
    setLoggingOut(true);
    clearAuth();
    navigate("/login", { replace: true });

    // Asegura que se limpien estados/efectos/polling pendientes en dev y prod.
    // (Si no hace falta, se puede quitar; pero ayuda cuando el navegador “se pega”.)
    setTimeout(() => window.location.reload(), 0);
  };

  return (
    <header className="bg-white shadow px-6 py-4 flex justify-between items-center">
      <h2 className="text-lg font-bold">Panel de Administración</h2>
      <button
        onClick={handleLogout}
        disabled={loggingOut}
        className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
      >
        Cerrar sesión
      </button>
    </header>
  );
}
