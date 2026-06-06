import { NavLink } from "react-router-dom";
import { getRole } from "../lib/auth";

export default function Sidebar() {
  const rol = getRole();

  const links = [
    { to: "/", label: "Inicio" },
    { to: "/dashboard", label: "Dashboard" },
    ...(rol === "admin" ? [{ to: "/usuarios", label: "Usuarios" }] : []),
    { to: "/departamentos", label: "Departamentos" },
    ...(rol === "inquilino" ? [] : [{ to: "/inquilinos", label: "Inquilinos" }]),
    { to: "/contratos", label: "Contratos" },
    { to: "/pagos", label: "Pagos" },
    ...(rol !== "inquilino" ? [{ to: "/reportes", label: "Reportes" }] : []),
  ];

  return (
    <aside className="w-64 bg-gray-800 text-white min-h-screen p-4">
      <h1 className="text-xl font-bold mb-6">Alquileres</h1>
      <nav className="flex flex-col gap-2">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `px-3 py-2 rounded ${
                isActive ? "bg-gray-700 font-bold" : "hover:bg-gray-700"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
