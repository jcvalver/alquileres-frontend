import { useEffect, useState } from "react";
import { reportesService } from "../services/reportesService";
import { useAuth } from "../contexts/AuthProvider";
import { getErrorMessage } from "../lib/errors";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";

type PagoPeriodo = {
  id: string;
  periodo: string;
  monto_esperado: number;
  monto_pagado: number;
  estado: { nombre: string } | null;
  tipos_pago: { nombre: string } | null;
  contrato:
    | {
        inquilino: { nombre: string; apellido: string } | null;
        departamento: { nombre: string } | null;
      }
    | null;
};

type EvolucionItem = {
  label: string;
  esperado: number;
  pagado: number;
};

const MESES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

function formatMoney(n: number) {
  return n.toLocaleString("es-PE", {
    style: "currency",
    currency: "PEN",
    maximumFractionDigits: 0,
  });
}

function formatPeriodo(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("es-AR", { month: "short", year: "numeric" });
}

function estadoBadgeClass(nombre: string) {
  const n = nombre.toLowerCase();
  if (n.includes("pagado")) return "bg-green-100 text-green-700";
  if (n.includes("pendiente")) return "bg-yellow-100 text-yellow-700";
  if (n.includes("atraso") || n.includes("atrasado")) return "bg-red-100 text-red-700";
  return "bg-gray-100 text-gray-700";
}

export default function Reportes() {
  const { role } = useAuth();
  const hoy = new Date();
  const [year, setYear] = useState(hoy.getFullYear());
  const [month, setMonth] = useState(hoy.getMonth() + 1);
  const [pagos, setPagos] = useState<PagoPeriodo[]>([]);
  const [atrasados, setAtrasados] = useState<PagoPeriodo[]>([]);
  const [evolucion, setEvolucion] = useState<EvolucionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    Promise.all([
      reportesService.getPagosPorPeriodo(year, month),
      reportesService.getPagosAtrasados(),
      reportesService.getEvolucion(6),
    ])
      .then(([p, a, e]) => {
        if (cancelled) return;
        setPagos(p);
        setAtrasados(a);
        setEvolucion(e);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(getErrorMessage(e, "Error al cargar reportes"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [year, month]);

  const totalEsperado = pagos.reduce((s, p) => s + (Number(p.monto_esperado) || 0), 0);
  const totalCobrado = pagos.reduce((s, p) => s + (Number(p.monto_pagado) || 0), 0);
  const totalPendiente = totalEsperado - totalCobrado;
  const porcentaje = totalEsperado > 0 ? Math.round((totalCobrado / totalEsperado) * 100) : 0;

  // Agrupar por tipo de pago
  const porTipo = Object.values(
    pagos.reduce((acc: Record<string, { nombre: string; esperado: number; cobrado: number }>, p) => {
      const tipo = p.tipos_pago?.nombre ?? "Sin tipo";
      if (!acc[tipo]) acc[tipo] = { nombre: tipo, esperado: 0, cobrado: 0 };
      acc[tipo].esperado += Number(p.monto_esperado) || 0;
      acc[tipo].cobrado += Number(p.monto_pagado) || 0;
      return acc;
    }, {})
  );

  const yearOptions = Array.from({ length: 4 }, (_, i) => hoy.getFullYear() - 1 + i);

  if (loading) return <div className="p-4 sm:p-6 text-sm text-gray-500">Cargando reportes...</div>;
  if (error) return <div className="p-4 sm:p-6 text-sm text-red-600">{error}</div>;

  return (
    <div className="p-4 sm:p-6 space-y-8 max-w-6xl">

      {/* ── Header + selector de período ── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-800">Reportes</h1>
        <div className="text-sm text-gray-500">{role ? (role === "admin" ? "Administrador" : role === "propietario" ? "Propietario" : "Inquilino") : ""}</div>
        <div className="flex gap-3 items-center">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="border rounded px-3 py-1.5 text-sm"
          >
            {MESES.map((m, i) => (
              <option key={i + 1} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="border rounded px-3 py-1.5 text-sm"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── KPI cards ── */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-blue-50">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-gray-500 uppercase tracking-wide">Esperado</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-600">{formatMoney(totalEsperado)}</p>
            <p className="text-xs text-gray-400">{pagos.length} pago{pagos.length !== 1 ? "s" : ""}</p>
          </CardContent>
        </Card>
        <Card className="bg-green-50">
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-gray-500 uppercase tracking-wide">Cobrado</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{formatMoney(totalCobrado)}</p>
            <p className="text-xs text-gray-400">{porcentaje}% del esperado</p>
          </CardContent>
        </Card>
        <Card className={totalPendiente > 0 ? "bg-yellow-50" : "bg-gray-50"}>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-gray-500 uppercase tracking-wide">Pendiente</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${totalPendiente > 0 ? "text-yellow-600" : "text-gray-400"}`}>
              {formatMoney(totalPendiente)}
            </p>
          </CardContent>
        </Card>
        <Card className={atrasados.length > 0 ? "bg-red-50" : "bg-gray-50"}>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs text-gray-500 uppercase tracking-wide">Atrasados</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${atrasados.length > 0 ? "text-red-600" : "text-gray-400"}`}>
              {atrasados.length}
            </p>
            <p className="text-xs text-gray-400">meses anteriores</p>
          </CardContent>
        </Card>
      </div>

      {/* ── Evolución + breakdown por tipo ── */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-gray-700">
              Evolución — Esperado vs Cobrado (últimos 6 meses)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {evolucion.length === 0 ? (
              <p className="text-sm text-gray-400">Sin datos.</p>
            ) : (
              <div className="h-44 sm:h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={evolucion} barCategoryGap="30%">
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `S/ ${(v / 1000).toFixed(0)}k`} />
                    <Tooltip
                      formatter={(value: number, name: string) => [
                        formatMoney(value),
                        name === "esperado" ? "Esperado" : "Cobrado",
                      ]}
                    />
                    <Legend formatter={(v) => (v === "esperado" ? "Esperado" : "Cobrado")} />
                    <Bar dataKey="esperado" fill="#93c5fd" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="pagado" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-gray-700">Por tipo — {MESES[month - 1]}</CardTitle>
          </CardHeader>
          <CardContent>
            {porTipo.length === 0 ? (
              <p className="text-sm text-gray-400">Sin pagos en el período.</p>
            ) : (
              <ul className="space-y-3">
                {porTipo.map((t) => {
                  const pct = t.esperado > 0 ? Math.round((t.cobrado / t.esperado) * 100) : 0;
                  return (
                    <li key={t.nombre}>
                      <div className="flex justify-between text-xs text-gray-600 mb-0.5">
                        <span className="capitalize">{t.nombre}</span>
                        <span>
                          {formatMoney(t.cobrado)} <span className="text-gray-400">/ {formatMoney(t.esperado)}</span>
                        </span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Tabla pagos del período ── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-gray-700">Pagos — {MESES[month - 1]} {year}</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          {pagos.length === 0 ? (
            <p className="text-sm text-gray-400 p-6">Sin pagos registrados para este período.</p>
          ) : (
            <table className="w-full text-sm min-w-[720px]">
              <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                <tr>
                  <th className="px-4 py-2 text-left">Departamento</th>
                  <th className="px-4 py-2 text-left">Inquilino</th>
                  <th className="px-4 py-2 text-left">Tipo</th>
                  <th className="px-4 py-2 text-right">Esperado</th>
                  <th className="px-4 py-2 text-right">Cobrado</th>
                  <th className="px-4 py-2 text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {pagos.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium">{p.contrato?.departamento?.nombre ?? "—"}</td>
                    <td className="px-4 py-2 text-gray-600">
                      {p.contrato?.inquilino ? `${p.contrato.inquilino.nombre} ${p.contrato.inquilino.apellido}` : "—"}
                    </td>
                    <td className="px-4 py-2 text-gray-500 capitalize">{p.tipos_pago?.nombre ?? "—"}</td>
                    <td className="px-4 py-2 text-right">{formatMoney(p.monto_esperado)}</td>
                    <td className="px-4 py-2 text-right">{formatMoney(p.monto_pagado)}</td>
                    <td className="px-4 py-2 text-center">
                      {p.estado && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${estadoBadgeClass(p.estado.nombre)}`}>
                          {p.estado.nombre}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50 text-sm font-semibold border-t">
                <tr>
                  <td className="px-4 py-2" colSpan={3}>
                    Total
                  </td>
                  <td className="px-4 py-2 text-right">{formatMoney(totalEsperado)}</td>
                  <td className="px-4 py-2 text-right text-green-700">{formatMoney(totalCobrado)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          )}
        </CardContent>
      </Card>

      {/* ── Tabla pagos atrasados ── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-red-600">Pagos atrasados ({atrasados.length})</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          {atrasados.length === 0 ? (
            <p className="text-sm text-gray-400 p-6">Sin pagos atrasados.</p>
          ) : (
            <table className="w-full text-sm min-w-[680px]">
              <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                <tr>
                  <th className="px-4 py-2 text-left">Departamento</th>
                  <th className="px-4 py-2 text-left">Inquilino</th>
                  <th className="px-4 py-2 text-left">Período</th>
                  <th className="px-4 py-2 text-right">Deuda</th>
                  <th className="px-4 py-2 text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {atrasados.map((p) => (
                  <tr key={p.id} className="hover:bg-red-50">
                    <td className="px-4 py-2 font-medium">{p.contrato?.departamento?.nombre ?? "—"}</td>
                    <td className="px-4 py-2 text-gray-600">
                      {p.contrato?.inquilino ? `${p.contrato.inquilino.nombre} ${p.contrato.inquilino.apellido}` : "—"}
                    </td>
                    <td className="px-4 py-2 text-gray-500">{formatPeriodo(p.periodo)}</td>
                    <td className="px-4 py-2 text-right font-semibold text-red-600">{formatMoney((Number(p.monto_esperado) || 0) - (Number(p.monto_pagado) || 0))}</td>
                    <td className="px-4 py-2 text-center">
                      {p.estado && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${estadoBadgeClass(p.estado.nombre)}`}>
                          {p.estado.nombre}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
