import { API_BASE_URL } from "../config/env";

export const buildApiUrl = (path: string) => {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${p}`;
};

export const getToken = () => localStorage.getItem("token");

export const authHeaders = (): HeadersInit => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const redirectToLogin = () => {
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  } catch {
    // ignore
  }
  // Evitar dependencia del router en helpers
  window.location.href = "/login";
};

export async function apiFetch(input: string, init: RequestInit = {}) {
  const url = buildApiUrl(input);
  const headers = new Headers(init.headers);

  // Default to JSON content-type when body is plain object/string and caller didn't set it.
  // Don't set it for FormData.
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  if (!isFormData && init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  // Attach Authorization if not already present
  if (!headers.has("Authorization")) {
    const auth = authHeaders();
    Object.entries(auth).forEach(([k, v]) => headers.set(k, String(v)));
  }

  const method = (init.method || "GET").toUpperCase();
  const t0 = performance.now();
  const isPagosEndpoint = typeof url === "string" && url.includes("/api/pagos");
  if (isPagosEndpoint) {
    console.debug(`[pagos] -> ${method} ${url}`);
  }

  const res = await fetch(url, { ...init, headers });

  if (isPagosEndpoint) {
    const ms = Math.round(performance.now() - t0);
    console.debug(`[pagos] <- ${method} ${url} ${res.status} (${ms}ms)`);
  }

  // Auto-logout on 401
  if (res.status === 401) {
    try {
      // Prefer runtime shim exposed by AuthProvider when available
      if (typeof window !== "undefined" && (window as any).__auth?.clearAuth) {
        (window as any).__auth.clearAuth();
      } else {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }
    } catch {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }

    // Redirigir al login un poquito después para dejar que el UI muestre el toast
    setTimeout(() => redirectToLogin(), 300);
  }

  return res;
}
