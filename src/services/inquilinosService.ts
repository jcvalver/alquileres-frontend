import { apiFetch } from "../lib/api";

export const inquilinosService = {
  async getAll() {
    const res = await apiFetch("/api/inquilinos");
    return res.json();
  },

  async getById(id: string) {
    const res = await apiFetch(`/api/inquilinos/${id}`);
    return res.json();
  },

  async create(data: any) {
    const res = await apiFetch("/api/inquilinos", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async update(id: string, data: any) {
    const res = await apiFetch(`/api/inquilinos/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async remove(id: string) {
    const res = await apiFetch(`/api/inquilinos/${id}`, {
      method: "DELETE",
    });
    return res.json();
  },
};
