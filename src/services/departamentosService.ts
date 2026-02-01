// src/services/departamentosService.ts
import { apiFetch } from "../lib/api";

export const departamentosService = {
  async getAll() {
    const res = await apiFetch("/api/departamentos");
    return res.json();
  },

  async getById(id: string) {
    const res = await apiFetch(`/api/departamentos/${id}`);
    return res.json();
  },

  async create(data: any) {
    const res = await apiFetch("/api/departamentos", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async update(id: string, data: any) {
    const res = await apiFetch(`/api/departamentos/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async remove(id: string) {
    const res = await apiFetch(`/api/departamentos/${id}`, {
      method: "DELETE",
    });
    return res.json();
  },
};
