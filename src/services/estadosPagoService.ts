import { apiFetch } from "../lib/api";

export const estadosPagoService = {
  async getAll() {
    const res = await apiFetch("/api/estadospago");
    return res.json();
  },

  async getById(id: string) {
    const res = await apiFetch(`/api/estadospago/${id}`);
    return res.json();
  },

};
