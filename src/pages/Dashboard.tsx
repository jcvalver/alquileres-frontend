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

type DashboardData = {
  contratos_activos: number;
  contratos_por_vencer: number;
  pagos_pendientes_mes: number;
  pagos_atrasados: number;
  ingreso_mes_actual: number;
  esperado_mes_actual: number;
  alertas: {
    contratos_por_vencer: { id: string; departamento: string; inquilino: string; fecha_fin: string }[];
    pagos_atrasados: {
      id: string;
      periodo: string;
      monto_esperado: number;
      monto_pagado: number;
      departamento: string;
      inquilino: string;
      estado: string;
    }[];
  };
};

type EvolucionItem = {
  label: string;
  esperado: number;
  pagado: number;
};

function formatMoney(n: number) {
  return n.toLocaleString("es-PE", { style: "currency", currency: "PEN", maximumFractionDigits: 0 });
}

function formatPeriodo(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("es-AR", { month: "short", year: "numeric" });
}

function diasHasta(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / 86_400_000);
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [evolucion, setEvolucion] = useState<EvolucionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { role: rol } = useAuth();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([reportesService.getDashboard(), reportesService.getEvolucion(6)])
      .then(([dash, evo]) => {
        if (cancelled) return;
        setData(dash);
        setEvolucion(evo);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(getErrorMessage(e, "Error al cargar el dashboard"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="p-6 text-gray-500 text-sm">Cargando dashboard...</div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 text-red-600 text-sm">
        {error || "No se pudieron cargar los datos."}
      </div>
    );
  }

  const porcentajeCobranza =
    data.esperado_mes_actual > 0
      ? Math.round((data.ingreso_mes_actual / data.esperado_mes_actual) * 100)
      : 0;

  const mesActual = new Date().toLocaleString("es-AR", { month: "long", year: "numeric" });

  const kpis = [
    {
      label: "Contratos activos",
      value: data.contratos_activos,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: `Cobrado en ${mesActual}`,
      value: formatMoney(data.ingreso_mes_actual),
      sub: `${porcentajeCobranza}% de ${formatMoney(data.esperado_mes_actual)}`,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      label: "Pagos pendientes (mes)",
      value: data.pagos_pendientes_mes,
      color: data.pagos_pendientes_mes > 0 ? "text-yellow-600" : "text-gray-500",
      bg: data.pagos_pendientes_mes > 0 ? "bg-yellow-50" : "bg-gray-50",
    },
    {
      label: "Pagos atrasados",
      value: data.pagos_atrasados,
      color: data.pagos_atrasados > 0 ? "text-red-600" : "text-gray-500",
      bg: data.pagos_atrasados > 0 ? "bg-red-50" : "bg-gray-50",
    },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-8 max-w-6xl">
      <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>

      {/* ── KPIs ── */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} className={k.bg}>
            <CardHeader className="pb-1">
              <CardTitle className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                {k.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className={`text-2xl sm:text-2xl font-bold ${k.color}`}>{k.value}</p>
              {k.sub && <p className="text-xs text-gray-400 mt-0.5">{k.sub}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ── Gráfico evolución ── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-gray-700">
            Evolución mensual — Esperado vs Cobrado
          </CardTitle>
        </CardHeader>
        <CardContent>
          {evolucion.length === 0 ? (
            <p className="text-sm text-gray-400">Sin datos de evolución.</p>
          ) : (
            <div className="h-44 sm:h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={evolucion} barCategoryGap="30%">
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `S/ ${(v / 1000).toFixed(0)}k`} />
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

      {/* ── Alertas (solo admin/propietario ven múltiples contratos) ── */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Contratos por vencer */}
        {(rol === "admin" || rol === "propietario" || data.alertas.contratos_por_vencer.length > 0) && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-orange-600">
                Contratos por vencer (próx. 30 días)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.alertas.contratos_por_vencer.length === 0 ? (
                <p className="text-sm text-gray-400">Sin contratos próximos a vencer.</p>
              ) : (
                <ul className="divide-y text-sm">
                  {data.alertas.contratos_por_vencer.map((c) => (
                    <li key={c.id} className="py-2 flex justify-between items-start gap-2">
                      <div>
                        <p className="font-medium text-gray-800">{c.departamento}</p>
                        <p className="text-gray-500">{c.inquilino}</p>
                      </div>
                      <span className="text-orange-500 text-xs font-semibold whitespace-nowrap">
                        {diasHasta(c.fecha_fin)}d
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        )}

        {/* Pagos atrasados */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-red-600">
              Pagos atrasados
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.alertas.pagos_atrasados.length === 0 ? (
              <p className="text-sm text-gray-400">Sin pagos atrasados.</p>
            ) : (
              <ul className="divide-y text-sm">
                {data.alertas.pagos_atrasados.map((p) => (
                  <li key={p.id} className="py-2 flex justify-between items-start gap-2">
                    <div>
                      <p className="font-medium text-gray-800">{p.departamento}</p>
                      <p className="text-gray-500">{p.inquilino} · {formatPeriodo(p.periodo)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-red-600 font-semibold">
                        {formatMoney((Number(p.monto_esperado) || 0) - (Number(p.monto_pagado) || 0))}
                      </p>
                      <p className="text-xs text-gray-400 capitalize">{p.estado}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
