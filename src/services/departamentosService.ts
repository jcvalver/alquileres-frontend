// src/services/departamentosService.ts
import { apiFetch } from "../lib/api";
import { assertApiOk } from "../lib/errors";

export const departamentosService = {
  async getAll() {
    const res = await apiFetch("/api/departamentos");
    await assertApiOk(res, "Error al obtener departamentos");
    return res.json();
  },

  async getMiActual() {
    const res = await apiFetch("/api/departamentos/mi/actual");
    await assertApiOk(res, "Error al obtener el departamento actual");
    return res.json();
  },

  async getById(id: string) {
    const res = await apiFetch(`/api/departamentos/${id}`);
    await assertApiOk(res, "Error al obtener departamento");
    return res.json();
  },

  async create(data: any) {
    const res = await apiFetch("/api/departamentos", {
      method: "POST",
      body: JSON.stringify(data),
    });
    await assertApiOk(res, "Error al crear departamento");
    return res.json();
  },

  async update(id: string, data: any) {
    const res = await apiFetch(`/api/departamentos/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    await assertApiOk(res, "Error al actualizar departamento");
    return res.json();
  },

  async remove(id: string) {
    const res = await apiFetch(`/api/departamentos/${id}`, {
      method: "DELETE",
    });
    await assertApiOk(res, "Error al eliminar departamento");
    return res.json();
  },
};
