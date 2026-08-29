import { apiFetch } from "../lib/api";
import { assertApiOk } from "../lib/errors";

export const contratosService = {
  getAll: async () => {
    const res = await apiFetch("/api/contratos");
    await assertApiOk(res, "Error al obtener contratos");
    return res.json();
  },

  getById: async (id: bigint) => {
    const res = await apiFetch(`/api/contratos/${id}`);
    await assertApiOk(res, "Error al obtener contrato");
    return res.json();
  },

  create: async (contrato: any) => {
    const res = await apiFetch("/api/contratos", {
      method: "POST",
      body: JSON.stringify(contrato, (_key, value) =>
        typeof value === "bigint" ? Number(value) : value,
      ),
    });
    await assertApiOk(res, "Error al crear contrato");
    return res.json();
  },

  update: async (id: bigint, contrato: any) => {
    const res = await apiFetch(`/api/contratos/${id}`, {
      method: "PUT",
      body: JSON.stringify(contrato, (_key, value) =>
        typeof value === "bigint" ? Number(value) : value,
      ),
    });
    await assertApiOk(res, "Error al actualizar contrato");
    return res.json();
  },

  remove: async (id: bigint) => {
    const res = await apiFetch(`/api/contratos/${id}`, { method: "DELETE" });
    await assertApiOk(res, "Error al eliminar contrato");
    return res.json();
  },
};
