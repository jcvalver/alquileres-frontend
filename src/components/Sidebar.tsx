import { NavLink } from "react-router-dom";
import { getRole } from "../lib/auth";
import { useEffect, useRef } from "react";

type SidebarProps = {
  mobile?: boolean;
  open?: boolean;
  onClose?: () => void;
};

export default function Sidebar({ mobile = false, open = false, onClose }: SidebarProps) {
  const rol = getRole();

  const links = [
    { to: "/", label: "Inicio" },
    { to: "/dashboard", label: "Dashboard" },
    ...(rol === "admin" ? [{ to: "/usuarios", label: "Usuarios" }] : []),
    ...(rol === "admin" ? [{ to: "/propietarios", label: "Propietarios" }] : []),
    ...(rol === "inquilino" ? [] : [{ to: "/inquilinos", label: "Inquilinos" }]),
    { to: "/departamentos", label: "Departamentos" },
    { to: "/contratos", label: "Contratos" },
    { to: "/pagos", label: "Pagos" },
    ...(rol !== "inquilino" ? [{ to: "/reportes", label: "Reportes" }] : []),
  ];

  // Logout handler commented out - not currently used
  // const handleLogout = () => {
  //   clearAuth();
  //   navigate("/login", { replace: true });
  //   setTimeout(() => window.location.reload(), 0);
  // };

  const drawerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Only activate keyboard handling when mobile drawer is open
    if (!mobile || !open) return;

    const container = drawerRef.current;
    if (!container) return;

    const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusable = Array.from(container.querySelectorAll<HTMLElement>(focusableSelector));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    // focus first element
    first?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose?.();
        return;
      }

      if (e.key === "Tab") {
        if (!first || !last) return;
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose, mobile, open]);

  // Desktop sidebar (visible on lg+)
  if (!mobile) {
    return (
      <aside className="hidden lg:flex flex-col w-64 bg-gray-800 text-white h-screen p-4 fixed top-0 left-0 z-40">
        <div>
          <h1 className="text-xl font-bold mb-6">Alquileres</h1>
          <nav className="flex flex-col gap-2">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `px-3 py-2 rounded ${isActive ? "bg-gray-700 font-bold" : "hover:bg-gray-700"}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>
    );
  }
  // Mobile drawer
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} aria-hidden="true" />
      <aside ref={drawerRef} className="w-64 bg-gray-800 text-white h-full p-4 z-50 flex flex-col" id="mobile-menu">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-lg font-bold">Alquileres</h1>
          <button
            onClick={onClose}
            aria-label="Cerrar menú"
            className="text-gray-300 hover:text-white px-2 py-1 rounded"
          >
            ✕
          </button>
        </div>

        <nav className="flex flex-col gap-2">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `px-3 py-2 rounded ${isActive ? "bg-gray-700 font-bold" : "hover:bg-gray-700"}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Logout is handled in the top Navbar; do not duplicate in the sidebar/drawer */}
      </aside>
    </div>
  );
}
