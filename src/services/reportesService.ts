import { apiFetch } from "../lib/api";

export const reportesService = {
  getDashboard: async () => {
    const res = await apiFetch(`/api/reportes/dashboard`);
    return res.json();
  },

  getEvolucion: async (meses = 6) => {
    const res = await apiFetch(`/api/reportes/evolucion?meses=${meses}`);
    return res.json();
  },

  getPagosPorPeriodo: async (year: number, month: number) => {
    const res = await apiFetch(`/api/reportes/pagos?year=${year}&month=${month}`);
    return res.json();
  },

  getPagosAtrasados: async () => {
    const res = await apiFetch(`/api/reportes/pagos-atrasados`);
    return res.json();
  },

  getContratosActivos: async () => {
    const res = await apiFetch(`/api/reportes/contratos-activos`);
    return res.json();
  },
};
