import { apiFetch } from "../lib/api";

export const propietariosService = {
  async getAll() {
    const res = await apiFetch("/api/propietarios");
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al obtener propietarios (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },

  async getDisponiblesConUsuarioId() {
    // Usar endpoint protegido /api/propietarios (requiere admin)
    // El frontend filtrará para mostrar solo sin usuario_id en CREATE
    const res = await apiFetch("/api/propietarios");
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al obtener propietarios (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },

  async getById(id: string) {
    const res = await apiFetch(`/api/propietarios/${id}`);
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al obtener propietario (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },

  async create(data: any) {
    const res = await apiFetch("/api/propietarios", {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al crear propietario (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },

  async update(id: string, data: any) {
    const res = await apiFetch(`/api/propietarios/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al actualizar propietario (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },

  async remove(id: string) {
    const res = await apiFetch(`/api/propietarios/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error al eliminar propietario (${res.status})${text ? `: ${text}` : ""}`);
    }
    return res.json();
  },
};
