import { apiFetch } from "../lib/api";

export const contratosService = {
  getAll: async () => {
    const res = await apiFetch("/api/contratos");
    if (!res.ok) throw new Error("Error al obtener contratos");
    return res.json();
  },

  getById: async (id: bigint) => {
    const res = await apiFetch(`/api/contratos/${id}`);
    if (!res.ok) throw new Error("Error al obtener contrato");
    return res.json();
  },

  create: async (contrato: any) => {
    const res = await apiFetch("/api/contratos", {
      method: "POST",
      body: JSON.stringify(contrato, (_key, value) =>
            typeof value === "bigint" ? Number(value) : value,
            )
      });
    if (!res.ok) throw new Error("Error al crear contrato");
    return res.json();
  },

  update: async (id: bigint, contrato: any) => {
    const res = await apiFetch(`/api/contratos/${id}`, {
      method: "PUT",
      body: JSON.stringify(contrato, (_key, value) =>
      typeof value === "bigint" ? Number(value) : value,
      )
    });
    if (!res.ok) throw new Error("Error al actualizar contrato");
    return res.json();
  },

  remove: async (id: bigint) => {
    const res = await apiFetch(`/api/contratos/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Error al eliminar contrato");
    return res.json();
  },
};
