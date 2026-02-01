import { apiFetch } from "../lib/api";

export const reportesService = {
  getDashboard: async (params?: { inicio?: string; fin?: string }) => {
    let path = `/api/reportes/dashboard`;
    if (params?.inicio && params?.fin) {
      path += `?inicio=${params.inicio}&fin=${params.fin}`;
    }
    const res = await apiFetch(path);
    return res.json();
  },

  getPagosAtrasados: async (params?: { inicio?: string; fin?: string }) => {
    let path = `/api/reportes/pagos-atrasados`;
    if (params?.inicio && params?.fin) {
      path += `?inicio=${params.inicio}&fin=${params.fin}`;
    }
    const res = await apiFetch(path);
    return res.json();
  },

  getContratosActivos: async () => {
    const res = await apiFetch(`/api/reportes/contratos-activos`);
    return res.json();
  },
};
