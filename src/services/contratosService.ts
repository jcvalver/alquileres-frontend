const API_URL = "http://localhost:4000/api/contratos";

export const contratosService = {
  getAll: async () => {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("Error al obtener contratos");
    return res.json();
  },

  getById: async (id: bigint) => {
    const res = await fetch(`${API_URL}/${id}`);
    if (!res.ok) throw new Error("Error al obtener contrato");
    return res.json();
  },

  create: async (contrato: any) => {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(contrato, (key, value) =>
            typeof value === "bigint" ? Number(value) : value,
            )
      });
    if (!res.ok) throw new Error("Error al crear contrato");
    return res.json();
  },

  update: async (id: bigint, contrato: any) => {
    const res = await fetch(`${API_URL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(contrato, (key, value) =>
      typeof value === "bigint" ? Number(value) : value,
      )
    });
    if (!res.ok) throw new Error("Error al actualizar contrato");
    return res.json();
  },

  remove: async (id: bigint) => {
    const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Error al eliminar contrato");
    return res.json();
  },
};
