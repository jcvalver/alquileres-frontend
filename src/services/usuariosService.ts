const API_URL = "http://localhost:4000/api/users";

const getToken = () => localStorage.getItem("token");

export const usuariosService = {
  getAll: async () => {
    const res = await fetch(API_URL, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (!res.ok) throw new Error("Error al obtener usuarios");
    return res.json();
  },

  getById: async (id: bigint) => {
    const res = await fetch(`${API_URL}/${id}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (!res.ok) throw new Error("Error al obtener usuario");
    return res.json();
  },

  create: async (usuario: any) => {
    const res = await fetch("http://localhost:4000/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(usuario),
    });
    if (!res.ok) throw new Error("Error al crear usuario");
    return res.json();
  },

  update: async (id: bigint, usuario: any) => {
    const res = await fetch(`${API_URL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" ,
                  Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify(usuario),
    });
    if (!res.ok) throw new Error("Error al actualizar usuario");
    return res.json();
  },

  remove: async (id: bigint) => {
    const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" ,
    headers: { Authorization: `Bearer ${getToken()}` },});
    if (!res.ok) throw new Error("Error al eliminar usuario");
    return res.json();
  },
};
