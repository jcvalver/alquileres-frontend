import type { UserRole } from "../types/auth";

type RouteKey =
  | "home"
  | "dashboard"
  | "usuarios"
  | "propietarios"
  | "inquilinos"
  | "departamentos"
  | "contratos"
  | "pagos"
  | "reportes";

export type RouteItem = {
  key: RouteKey;
  to: string;
  label: string;
  allowedRoles: UserRole[];
};

const ALL_ROLES: UserRole[] = ["admin", "propietario", "inquilino"];
const ADMIN_AND_PROPIETARIO: UserRole[] = ["admin", "propietario"];
const ADMIN_ONLY: UserRole[] = ["admin"];

export const APP_ROUTES: RouteItem[] = [
  { key: "home", to: "/", label: "Inicio", allowedRoles: ALL_ROLES },
  { key: "dashboard", to: "/dashboard", label: "Dashboard", allowedRoles: ALL_ROLES },
  { key: "usuarios", to: "/usuarios", label: "Usuarios", allowedRoles: ADMIN_ONLY },
  { key: "propietarios", to: "/propietarios", label: "Propietarios", allowedRoles: ADMIN_ONLY },
  { key: "inquilinos", to: "/inquilinos", label: "Inquilinos", allowedRoles: ADMIN_AND_PROPIETARIO },
  { key: "departamentos", to: "/departamentos", label: "Departamentos", allowedRoles: ALL_ROLES },
  { key: "contratos", to: "/contratos", label: "Contratos", allowedRoles: ALL_ROLES },
  { key: "pagos", to: "/pagos", label: "Pagos", allowedRoles: ALL_ROLES },
  { key: "reportes", to: "/reportes", label: "Reportes", allowedRoles: ADMIN_AND_PROPIETARIO },
];

export function canAccessPath(path: string, role: UserRole | null): boolean {
  if (!role) return false;
  const route = APP_ROUTES.find((r) => r.to === path);
  if (!route) return false;
  return route.allowedRoles.includes(role);
}
