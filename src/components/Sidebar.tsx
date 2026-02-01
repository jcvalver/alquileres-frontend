import { NavLink } from "react-router-dom";

export default function Sidebar() {
  const links = [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/usuarios", label: "Usuarios" },
    { to: "/departamentos", label: "Departamentos" },
    { to: "/inquilinos", label: "Inquilinos" },
    { to: "/contratos", label: "Contratos" },
    { to: "/pagos", label: "Pagos" },
  //  { to: "/reportes", label: "Reportes" },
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
