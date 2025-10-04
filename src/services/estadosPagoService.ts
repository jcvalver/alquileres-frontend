const API_URL = "http://localhost:4000/api/estadospago"; // Ajusta si tu backend corre en otro puerto

const getToken = () => localStorage.getItem("token");

export const estadosPagoService = {
  async getAll() {
    const res = await fetch(API_URL, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    return res.json();
  },

  async getById(id: string) {
    const res = await fetch(`${API_URL}/${id}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    return res.json();
  },

};
