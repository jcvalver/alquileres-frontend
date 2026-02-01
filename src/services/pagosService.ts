import { apiFetch } from "../lib/api";

export const pagosService = {
  getAll: async () => {
    const res = await apiFetch("/api/pagos");
    if (!res.ok) throw new Error("Error al obtener pagos");
    return res.json();
  },

  getById: async (id: bigint) => {
    const res = await apiFetch(`/api/pagos/${id}`);
    if (!res.ok) throw new Error("Error al obtener pago");
    return res.json();
  },

  create: async (pago: any) => {
    const res = await apiFetch("/api/pagos", {
      method: "POST",
  body: JSON.stringify(pago, (_key, value) =>
            typeof value === "bigint" ? Number(value) : value,
            )
      });
    if (!res.ok) throw new Error("Error al crear pago");
    return res.json();
  },

  update: async (id: bigint, pago: any) => {
    const res = await apiFetch(`/api/pagos/${id}`, {
      method: "PUT",
  body: JSON.stringify(pago, (_key, value) =>
            typeof value === "bigint" ? Number(value) : value,
            )
      });
    if (!res.ok) throw new Error("Error al actualizar pago");
    return res.json();
  },

  remove: async (id: bigint) => {
    const res = await apiFetch(`/api/pagos/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Error al eliminar pago");
    return res.json();
  },
};
