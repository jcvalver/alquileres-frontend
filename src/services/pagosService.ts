const API_URL = "http://localhost:4000/api/pagos";

export const pagosService = {
  getAll: async () => {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("Error al obtener pagos");
    return res.json();
  },

  getById: async (id: bigint) => {
    const res = await fetch(`${API_URL}/${id}`);
    if (!res.ok) throw new Error("Error al obtener pago");
    return res.json();
  },

  create: async (pago: any) => {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pago, (key, value) =>
            typeof value === "bigint" ? Number(value) : value,
            )
      });
    if (!res.ok) throw new Error("Error al crear pago");
    return res.json();
  },

  update: async (id: bigint, pago: any) => {
    const res = await fetch(`${API_URL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pago, (key, value) =>
            typeof value === "bigint" ? Number(value) : value,
            )
      });
    if (!res.ok) throw new Error("Error al actualizar pago");
    return res.json();
  },

  remove: async (id: bigint) => {
    const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Error al eliminar pago");
    return res.json();
  },
};
