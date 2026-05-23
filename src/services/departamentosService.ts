// src/services/departamentosService.ts
import { apiFetch } from "../lib/api";

export const departamentosService = {
  async getAll() {
    const res = await apiFetch("/api/departamentos");
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al obtener departamentos (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },

  async getMiActual() {
    const res = await apiFetch("/api/departamentos/mi/actual");
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al obtener el departamento actual (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },

  async getById(id: string) {
    const res = await apiFetch(`/api/departamentos/${id}`);
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al obtener departamento (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },

  async create(data: any) {
    const res = await apiFetch("/api/departamentos", {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al crear departamento (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },

  async update(id: string, data: any) {
    const res = await apiFetch(`/api/departamentos/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al actualizar departamento (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },

  async remove(id: string) {
    const res = await apiFetch(`/api/departamentos/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al eliminar departamento (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },
};
