import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getRole, type UserRole } from "../lib/auth";

type RoleRouteProps = {
  allowedRoles: UserRole[];
};

export default function RoleRoute({ allowedRoles }: RoleRouteProps) {
  const role = getRole();
  const location = useLocation();

  if (!role) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!allowedRoles.includes(role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
