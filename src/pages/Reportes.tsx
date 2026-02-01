import { useEffect, useState } from "react";
import { reportesService } from "../services/reportesService";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";

const COLORS = ["#4F46E5", "#EF4444"];

export default function Reportes() {
  const [dashboard, setDashboard] = useState<any>(null);
  const [pagosAtrasados, setPagosAtrasados] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // filtros
  const [inicio, setInicio] = useState("");
  const [fin, setFin] = useState("");

  async function fetchData(params?: { inicio?: string; fin?: string }) {
    try {
      setLoading(true);
      const [dash, atrasados, activos] = await Promise.all([
        reportesService.getDashboard(params),
        reportesService.getPagosAtrasados(params),
        reportesService.getContratosActivos(),
      ]);
      setDashboard(dash);
      setPagosAtrasados(atrasados);
      // activos is currently only reflected via dashboard totals/graph; keep call for backend warm-up.
      void activos;
    } catch (err) {
      console.error("Error cargando reportes:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  const aplicarFiltro = () => {
    if (inicio && fin) {
      fetchData({ inicio, fin });
    }
  };

  if (loading) return <p className="p-6">Cargando reportes...</p>;

  const pagosData = pagosAtrasados.map((pago) => ({
    inquilino: `${pago.contratos.inquilinos.nombre} ${pago.contratos.inquilinos.apellido}`,
    monto: Number(pago.monto_esperado),
  }));

  const contratosData = [
    { name: "Activos", value: dashboard?.totalContratosActivos || 0 },
    {
      name: "No activos",
      value: (dashboard?.totalContratos || 0) - (dashboard?.totalContratosActivos || 0),
    },
  ];

  return (
    <div className="p-6 space-y-8">
      <h1 className="text-2xl font-bold text-primary">📊 Reportes</h1>

      {/* filtros */}
      <div className="bg-white shadow rounded p-4 flex flex-col md:flex-row items-center gap-4">
        <div>
          <label className="block text-sm font-medium">Inicio</label>
          <input
            type="date"
            value={inicio}
            onChange={(e) => setInicio(e.target.value)}
            className="border rounded px-2 py-1"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Fin</label>
          <input
            type="date"
            value={fin}
            onChange={(e) => setFin(e.target.value)}
            className="border rounded px-2 py-1"
          />
        </div>
        <button
          onClick={aplicarFiltro}
          className="bg-primary text-white px-4 py-2 rounded hover:bg-primary-dark"
        >
          Aplicar filtro
        </button>
      </div>

      {/* Dashboard Cards */}
      {dashboard && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white shadow rounded p-4">
            <h2 className="font-semibold">Contratos activos</h2>
            <p className="text-2xl">{dashboard.totalContratosActivos}</p>
          </div>
          <div className="bg-white shadow rounded p-4">
            <h2 className="font-semibold">Pagos pendientes</h2>
            <p className="text-2xl">{dashboard.totalPagosPendientes}</p>
          </div>
          <div className="bg-white shadow rounded p-4">
            <h2 className="font-semibold">Pagos atrasados</h2>
            <p className="text-2xl">{dashboard.totalPagosAtrasados}</p>
          </div>
        </div>
      )}

      {/* Gráfico de barras */}
      <div className="bg-white shadow rounded p-6">
        <h2 className="font-bold mb-4">⚠️ Pagos atrasados por inquilino</h2>
        {pagosData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={pagosData}>
              <XAxis dataKey="inquilino" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="monto" fill="#EF4444" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p>No hay pagos atrasados 🎉</p>
        )}
      </div>

      {/* Gráfico de pastel */}
      <div className="bg-white shadow rounded p-6">
        <h2 className="font-bold mb-4">📑 Contratos activos vs no activos</h2>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={contratosData}
              cx="50%"
              cy="50%"
              outerRadius={100}
              dataKey="value"
              label
            >
              {contratosData.map((_entry, index) => (
                <Cell key={index} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
