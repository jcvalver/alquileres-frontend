import { Link } from "react-router-dom";
import { getUser, getRole } from "../lib/auth";

type Section = {
  to: string;
  title: string;
  description: string;
  roles: Array<"admin" | "propietario" | "inquilino">;
  color: string;
};

const SECTIONS: Section[] = [
  {
    to: "/dashboard",
    title: "Dashboard",
    description:
      "Resumen ejecutivo en tiempo real: contratos activos, cobranza del mes, pagos atrasados y alertas de vencimientos próximos.",
    roles: ["admin", "propietario", "inquilino"],
    color: "border-blue-400",
  },
  {
    to: "/departamentos",
    title: "Departamentos",
    description:
      "Listado de unidades disponibles y alquiladas. Visualiza si cada departamento tiene un contrato activo.",
    roles: ["admin", "propietario", "inquilino"],
    color: "border-indigo-400",
  },
  {
    to: "/contratos",
    title: "Contratos",
    description:
      "Gestiona los contratos de alquiler: fechas de inicio y fin, inquilino asignado, estado y condiciones.",
    roles: ["admin", "propietario", "inquilino"],
    color: "border-purple-400",
  },
  {
    to: "/pagos",
    title: "Pagos",
    description:
      "Registra y consulta los pagos de alquiler por contrato. Filtra por período, tipo y estado de cobro.",
    roles: ["admin", "propietario", "inquilino"],
    color: "border-green-400",
  },
  {
    to: "/inquilinos",
    title: "Inquilinos",
    description:
      "Administra los datos de cada inquilino: información de contacto, DNI y contratos asociados.",
    roles: ["admin", "propietario"],
    color: "border-yellow-400",
  },
  {
    to: "/propietarios",
    title: "Propietarios",
    description:
      "Gestiona los propietarios del sistema: información de contacto, DNI, teléfono, correo y estado.",
    roles: ["admin"],
    color: "border-cyan-400",
  },
  {
    to: "/reportes",
    title: "Reportes",
    description:
      "Analiza la cobranza por período: montos esperados vs cobrados, pagos atrasados y evolución mensual.",
    roles: ["admin", "propietario"],
    color: "border-orange-400",
  },
  {
    to: "/usuarios",
    title: "Usuarios",
    description:
      "Gestiona las cuentas de acceso al sistema: creación de usuarios, asignación de roles y contraseñas.",
    roles: ["admin"],
    color: "border-red-400",
  },
];

const ROL_LABEL: Record<string, string> = {
  admin: "Administrador",
  propietario: "Propietario",
  inquilino: "Inquilino",
};

export default function Home() {
  const user = getUser();
  const rol = getRole();

  const visibleSections = SECTIONS.filter(
    (s) => rol && s.roles.includes(rol as "admin" | "propietario" | "inquilino")
  );

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-5xl mx-auto">

      {/* ── Bienvenida ── */}
      <div className="bg-gradient-to-r from-gray-800 to-gray-700 rounded-xl p-4 sm:p-6 text-white">
        <p className="text-xs sm:text-sm text-gray-300 mb-1 uppercase tracking-wide">
          {rol ? ROL_LABEL[rol] : ""}
        </p>
        <h1 className="text-lg sm:text-2xl font-bold">
          Bienvenido{user?.email ? `, ${user.email}` : ""}
        </h1>
        <p className="text-gray-300 mt-1 text-xs sm:text-sm">
          Sistema de gestión de alquileres · v1.0.0
        </p>
      </div>

      {/* ── Descripción general ── */}
      <div>
        <h2 className="text-lg font-semibold text-gray-700 mb-1">¿Qué puedes hacer?</h2>
        <p className="text-sm text-gray-500">
          A continuación encontrarás las secciones disponibles para tu perfil. Haz clic en
          cualquier tarjeta para ir directamente.
        </p>
      </div>

      {/* ── Cards de secciones ── */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visibleSections.map((s) => (
          <Link
            key={s.to}
            to={s.to}
            role="article"
            aria-label={s.title}
            className={`block border-l-4 ${s.color} bg-white rounded-md sm:rounded-lg shadow-sm p-4 sm:p-5 hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-indigo-300`}
          >
            <h3 className="font-semibold text-gray-800 mb-1 text-sm sm:text-base">{s.title}</h3>
            <p className="text-sm text-gray-500 leading-relaxed line-clamp-3">{s.description}</p>
          </Link>
        ))}
      </div>

      {/* ── Pie ── */}
      <p className="text-xs sm:text-sm text-gray-400 text-center pt-4">
        Ante cualquier duda consultá con el administrador del sistema.
      </p>
    </div>
  );
}
