export type UserRole = "admin" | "propietario" | "inquilino";

export type AuthUser = {
  id?: string | number;
  email?: string;
  rol?: UserRole;
  inquilinoId?: string | null;
};

const USER_KEY = "user";

export function getUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setUser(user: AuthUser | null) {
  if (!user) {
    localStorage.removeItem(USER_KEY);
    return;
  }
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem("token");
  localStorage.removeItem(USER_KEY);
}

export function getRole(): UserRole | null {
  const u = getUser();
  return (u?.rol as UserRole) ?? null;
}

export function canWrite(): boolean {
  const rol = getRole();
  return rol === "admin" || rol === "propietario";
}
