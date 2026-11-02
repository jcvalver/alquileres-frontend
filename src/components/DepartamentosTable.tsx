import { Pencil, Trash2, Home } from "lucide-react";
import { formatMoney, getEstadoBadgeClass, getContratoStatusClass } from "../lib/departamento-styles";

interface Departamento {
  id: string;
  nombre: string;
  direccion: string;
  descripcion: string;
  precio_mensual: number;
  estado?: string;
  tiene_contrato_activo?: boolean;
  estados_departamento?: { nombre?: string | null } | null;
}

interface Props {
  departamentos: Departamento[];
  loading: boolean;
  writeEnabled: boolean;
  onEdit: (departamento: Departamento) => void;
  onDelete: (id: string) => void;
}

export function DepartamentosTable({ departamentos, loading, writeEnabled, onEdit, onDelete }: Props) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
        <p className="text-sm text-gray-400">Cargando departamentos...</p>
      </div>
    );
  }

  if (departamentos.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
        <p className="text-sm text-gray-400">No hay departamentos registrados.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-200 ring-1 ring-gray-100">
      {/* Mobile: Cards */}
      <div className="sm:hidden p-4 space-y-3">
        {departamentos.map((dep) => (
          <div key={dep.id} className="bg-white border rounded-lg p-3 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="text-sm font-semibold text-slate-800 truncate">{dep.nombre}</div>
                <div className="text-xs text-slate-600 mt-1">{dep.direccion}</div>
                <div className="text-xs text-slate-600 mt-1">{dep.descripcion}</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold">{formatMoney(dep.precio_mensual)}</div>
                <div className="text-xs text-slate-500 mt-1">
                  {dep.tiene_contrato_activo ? "Activo" : "Sin contrato"}
                </div>
                <span
                  className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-semibold ${getEstadoBadgeClass(
                    dep.estados_departamento?.nombre || dep.estado
                  )}`}
                >
                  {dep.estados_departamento?.nombre || dep.estado || "—"}
                </span>
              </div>
            </div>

            {writeEnabled && (
              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  onClick={() => onEdit(dep)}
                  className="px-3 py-1 rounded bg-indigo-50 text-indigo-700 text-sm hover:bg-indigo-100 transition-colors"
                >
                  Editar
                </button>
                <button
                  onClick={() => onDelete(dep.id)}
                  className="px-3 py-1 rounded bg-red-50 text-red-600 text-sm hover:bg-red-100 transition-colors"
                >
                  Eliminar
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Desktop/Tablet: Table */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-sm min-w-[900px]">
          <thead className="bg-slate-100 text-slate-600 uppercase text-xs border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 text-center w-10">#</th>
              <th className="px-4 py-3 text-left">Nombre (Alias)</th>
              <th className="px-4 py-3 text-left">Descripción</th>
              <th className="px-4 py-3 text-left">Dirección</th>
              <th className="px-4 py-3 text-right">Precio/mes</th>
              <th className="px-4 py-3 text-center">Estado</th>
              <th className="px-4 py-3 text-center">Contrato</th>
              {writeEnabled && <th className="px-4 py-3 text-center">Acciones</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {departamentos.map((dep, idx) => (
              <tr
                key={dep.id}
                className="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/60 transition-colors"
              >
                <td className="px-4 py-3 text-center text-slate-400">{idx + 1}</td>
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-800 flex items-center gap-2">
                    <Home size={15} className="text-slate-400" />
                    {dep.nombre}
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600">{dep.descripcion}</td>
                <td className="px-4 py-3 text-slate-700">{dep.direccion}</td>
                <td className="px-4 py-3 text-right font-semibold text-slate-800">
                  {formatMoney(dep.precio_mensual)}
                </td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${getEstadoBadgeClass(
                      dep.estados_departamento?.nombre || dep.estado
                    )}`}
                  >
                    {dep.estados_departamento?.nombre || dep.estado || "—"}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${getContratoStatusClass(
                      dep.tiene_contrato_activo
                    )}`}
                  >
                    {dep.tiene_contrato_activo ? "Activo" : "Sin contrato"}
                  </span>
                </td>
                {writeEnabled && (
                  <td className="px-4 py-3 text-center">
                    <div className="flex justify-center gap-1">
                      <button
                        onClick={() => onEdit(dep)}
                        title="Editar departamento"
                        className="p-1.5 rounded-md text-indigo-600 hover:bg-indigo-50 transition-colors"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => onDelete(dep.id)}
                        title="Eliminar departamento"
                        className="p-1.5 rounded-md text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
