import { apiFetch } from "../lib/api";
import { assertApiOk } from "../lib/errors";

export const propietariosService = {
  async getAll() {
    const res = await apiFetch("/api/propietarios");
    await assertApiOk(res, "Error al obtener propietarios");
    return res.json();
  },

  async getDisponiblesConUsuarioId() {
    // Usar endpoint protegido /api/propietarios (requiere admin)
    // El frontend filtrará para mostrar solo sin usuario_id en CREATE
    const res = await apiFetch("/api/propietarios");
    await assertApiOk(res, "Error al obtener propietarios");
    return res.json();
  },

  async getById(id: string) {
    const res = await apiFetch(`/api/propietarios/${id}`);
    await assertApiOk(res, "Error al obtener propietario");
    return res.json();
  },

  async create(data: any) {
    const res = await apiFetch("/api/propietarios", {
      method: "POST",
      body: JSON.stringify(data),
    });
    await assertApiOk(res, "Error al crear propietario");
    return res.json();
  },

  async update(id: string, data: any) {
    const res = await apiFetch(`/api/propietarios/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    await assertApiOk(res, "Error al actualizar propietario");
    return res.json();
  },

  async remove(id: string) {
    const res = await apiFetch(`/api/propietarios/${id}`, {
      method: "DELETE",
    });
    await assertApiOk(res, "Error al eliminar propietario");
    return res.json();
  },
};
