import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthProvider";

type NavbarProps = {
  onOpenMenu?: () => void;
};

export default function Navbar({ onOpenMenu }: NavbarProps) {
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const { clearAuth } = useAuth();

  const handleLogout = () => {
    if (loggingOut) return;
    setLoggingOut(true);
    clearAuth();
    navigate("/login", { replace: true });
    setTimeout(() => window.location.reload(), 0);
  };

  return (
    <header className="bg-white shadow px-4 sm:px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          id="mobile-menu-button"
          onClick={onOpenMenu}
          className="block lg:hidden text-gray-700 bg-gray-100 p-2 rounded"
          aria-label="Abrir menú"
          aria-expanded="false"
          aria-controls="mobile-menu"
        >
          ☰
        </button>
        <h2 className="text-lg font-bold">Panel de Administración</h2>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="inline-flex bg-red-500 text-white px-3 py-1.5 rounded hover:bg-red-600"
          aria-label="Cerrar sesión"
        >
          Cerrar sesión
        </button>
      </div>
    </header>
  );
}
