import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { UserRole } from "../types/auth";
import { useAuth } from "../contexts/AuthProvider";

type RoleRouteProps = {
  allowedRoles: UserRole[];
};

export default function RoleRoute({ allowedRoles }: RoleRouteProps) {
  const { role } = useAuth();
  const location = useLocation();

  if (!role) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!allowedRoles.includes(role)) return <Navigate to="/" replace />;
  return <Outlet />;
}
