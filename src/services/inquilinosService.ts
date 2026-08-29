import { apiFetch } from "../lib/api";
import { assertApiOk } from "../lib/errors";

export const inquilinosService = {
  async getAll() {
    const res = await apiFetch("/api/inquilinos");
    await assertApiOk(res, "Error al obtener inquilinos");
    return res.json();
  },

  async getDisponiblesConUsuarioId() {
    // Usar endpoint protegido /api/inquilinos (requiere admin/propietario)
    // El frontend filtrará para mostrar solo sin usuario_id en CREATE
    const res = await apiFetch("/api/inquilinos");
    await assertApiOk(res, "Error al obtener inquilinos");
    return res.json();
  },

  async getById(id: string) {
    const res = await apiFetch(`/api/inquilinos/${id}`);
    await assertApiOk(res, "Error al obtener inquilino");
    return res.json();
  },

  async create(data: any) {
    const res = await apiFetch("/api/inquilinos", {
      method: "POST",
      body: JSON.stringify(data),
    });
    await assertApiOk(res, "Error al crear inquilino");
    return res.json();
  },

  async update(id: string, data: any) {
    const res = await apiFetch(`/api/inquilinos/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    await assertApiOk(res, "Error al actualizar inquilino");
    return res.json();
  },

  async remove(id: string) {
    const res = await apiFetch(`/api/inquilinos/${id}`, {
      method: "DELETE",
    });
    await assertApiOk(res, "Error al eliminar inquilino");
    return res.json();
  },
};
