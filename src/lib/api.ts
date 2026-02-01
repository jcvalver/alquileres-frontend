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

  const res = await fetch(url, { ...init, headers });

  // Auto-logout on 401
  if (res.status === 401) {
    localStorage.removeItem("token");
  }

  return res;
}
