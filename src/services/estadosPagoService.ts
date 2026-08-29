import { apiFetch } from "../lib/api";
import { assertApiOk } from "../lib/errors";

export const estadosPagoService = {
  async getAll() {
    const res = await apiFetch("/api/estadospago");
    await assertApiOk(res, "Error al obtener estados de pago");
    return res.json();
  },

  async getById(id: string) {
    const res = await apiFetch(`/api/estadospago/${id}`);
    await assertApiOk(res, "Error al obtener estado de pago");
    return res.json();
  },
};
