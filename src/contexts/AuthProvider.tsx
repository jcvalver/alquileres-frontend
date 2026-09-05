import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { AuthUser, UserRole } from "../types/auth";

type AuthContextType = {
  user: AuthUser | null;
  role: UserRole | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (token: string | null, user: AuthUser | null) => void;
  clearAuth: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("token"));
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem("user");
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "token") setToken(localStorage.getItem("token"));
      if (e.key === "user") {
        try {
          setUser(e.newValue ? (JSON.parse(e.newValue) as AuthUser) : null);
        } catch {
          setUser(null);
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setAuth = (t: string | null, u: AuthUser | null) => {
    if (t) localStorage.setItem("token", t); else localStorage.removeItem("token");
    if (u) localStorage.setItem("user", JSON.stringify(u)); else localStorage.removeItem("user");
    setToken(t);
    setUser(u);
  };

  const clearAuth = () => setAuth(null, null);

  const role = (user?.rol as UserRole) ?? null;
  const value = useMemo(() => ({ user, role, token, isAuthenticated: !!token, setAuth, clearAuth }), [user, role, token]);

  useEffect(() => {
    // expose a minimal global shim so legacy helpers can read current auth state
    try {
      // expose minimal runtime helpers but do NOT expose tokens or secrets
      (window as any).__auth = {
        getUser: () => user,
        getRole: () => role,
        canWrite: () => role === "admin" || role === "propietario",
        setAuth,
        clearAuth,
        // token intentionally omitted to avoid exposing sensitive data to potential XSS
      };
    } catch {
      // ignore in non-browser envs
    }
    return () => {
      try {
        delete (window as any).__auth;
      } catch {}
    };
  }, [user, role, token, setAuth, clearAuth]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
