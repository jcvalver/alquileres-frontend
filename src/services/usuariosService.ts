import { apiFetch } from "../lib/api";

export const usuariosService = {
  getAll: async () => {
    const res = await apiFetch("/api/users");
    if (!res.ok) throw new Error("Error al obtener usuarios");
    return res.json();
  },

  getById: async (id: bigint) => {
    const res = await apiFetch(`/api/users/${id}`);
    if (!res.ok) throw new Error("Error al obtener usuario");
    return res.json();
  },

  create: async (usuario: any) => {
    const res = await apiFetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(usuario),
    });
    if (!res.ok) throw new Error("Error al crear usuario");
    return res.json();
  },

  update: async (id: bigint, usuario: any) => {
    const res = await apiFetch(`/api/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(usuario),
    });
    if (!res.ok) throw new Error("Error al actualizar usuario");
    return res.json();
  },

  remove: async (id: bigint) => {
    const res = await apiFetch(`/api/users/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Error al eliminar usuario");
    return res.json();
  },
};
