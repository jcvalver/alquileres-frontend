import { apiFetch } from "../lib/api";
import { assertApiOk } from "../lib/errors";

export const usuariosService = {
  getAll: async () => {
    const res = await apiFetch("/api/users");
    await assertApiOk(res, "Error al obtener usuarios");
    return res.json();
  },

  getById: async (id: bigint) => {
    const res = await apiFetch(`/api/users/${id}`);
    await assertApiOk(res, "Error al obtener usuario");
    return res.json();
  },

  create: async (usuario: any) => {
    const res = await apiFetch("/api/auth/admin/register", {
      method: "POST",
      body: JSON.stringify(usuario),
    });
    await assertApiOk(res, "Error al crear usuario");
    return res.json();
  },

  update: async (id: bigint, usuario: any) => {
    const res = await apiFetch(`/api/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(usuario),
    });
    await assertApiOk(res, "Error al actualizar usuario");
    return res.json();
  },

  remove: async (id: bigint) => {
    const res = await apiFetch(`/api/users/${id}`, { method: "DELETE" });
    await assertApiOk(res, "Error al eliminar usuario");
    return res.json();
  },
};
