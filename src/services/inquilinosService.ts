import { apiFetch } from "../lib/api";

export const inquilinosService = {
  async getAll() {
    const res = await apiFetch("/api/inquilinos");
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al obtener inquilinos (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },

  async getDisponiblesParaUsuario() {
    const list = await this.getAll();
    return (list || []).filter((i: any) => !i.usuario_id);
  },

  async getById(id: string) {
    const res = await apiFetch(`/api/inquilinos/${id}`);
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al obtener inquilino (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },

  async create(data: any) {
    const res = await apiFetch("/api/inquilinos", {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al crear inquilino (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },

  async update(id: string, data: any) {
    const res = await apiFetch(`/api/inquilinos/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al actualizar inquilino (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },

  async remove(id: string) {
    const res = await apiFetch(`/api/inquilinos/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al eliminar inquilino (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },
};
