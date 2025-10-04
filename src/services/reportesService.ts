const API_URL = "http://localhost:4000"; // ajusta según tu backend

export const reportesService = {
  getDashboard: async (params?: { inicio?: string; fin?: string }) => {
    let url = `${API_URL}/reportes/dashboard`;
    if (params?.inicio && params?.fin) {
      url += `?inicio=${params.inicio}&fin=${params.fin}`;
    }
    const res = await fetch(url);
    return res.json();
  },

  getPagosAtrasados: async (params?: { inicio?: string; fin?: string }) => {
    let url = `${API_URL}/reportes/pagos-atrasados`;
    if (params?.inicio && params?.fin) {
      url += `?inicio=${params.inicio}&fin=${params.fin}`;
    }
    const res = await fetch(url);
    return res.json();
  },

  getContratosActivos: async () => {
    const res = await fetch(`${API_URL}/reportes/contratos-activos`);
    return res.json();
  },
};
