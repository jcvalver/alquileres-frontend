import { apiFetch } from "../lib/api";
import { assertApiOk } from "../lib/errors";

export const reportesService = {
  getDashboard: async () => {
    const res = await apiFetch(`/api/reportes/dashboard`);
    await assertApiOk(res, "Error al obtener el dashboard");
    return res.json();
  },

  getEvolucion: async (meses = 6) => {
    const res = await apiFetch(`/api/reportes/evolucion?meses=${meses}`);
    await assertApiOk(res, "Error al obtener la evolución");
    return res.json();
  },

  getPagosPorPeriodo: async (year: number, month: number) => {
    const res = await apiFetch(`/api/reportes/pagos?year=${year}&month=${month}`);
    await assertApiOk(res, "Error al obtener pagos por período");
    return res.json();
  },

  getPagosAtrasados: async () => {
    const res = await apiFetch(`/api/reportes/pagos-atrasados`);
    await assertApiOk(res, "Error al obtener pagos atrasados");
    return res.json();
  },

  getContratosActivos: async () => {
    const res = await apiFetch(`/api/reportes/contratos-activos`);
    await assertApiOk(res, "Error al obtener contratos activos");
    return res.json();
  },
};
