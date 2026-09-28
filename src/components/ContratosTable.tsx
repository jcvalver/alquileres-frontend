import { FileText, Pencil, Trash2 } from "lucide-react";
import { formatDate, formatMoney, getBadgeClasses } from "../lib/contrato-styles";
import { getActionButtonColor, getActionButtonHoverClass } from "../lib/common-styles";

interface Contrato {
  id: string | number;
  departamento_id: string | number;
  inquilino_id: string | number;
  fecha_inicio: string;
  fecha_fin?: string | null;
  monto_mensual: number | string;
  dia_vencimiento: number;
  estados_contrato?: { nombre?: string | null } | null;
  departamentos?: { nombre?: string | null } | null;
  inquilinos?: { nombre?: string | null; apellido?: string | null } | null;
}

interface Props {
  contratos: Contrato[];
  loading: boolean;
  writeEnabled: boolean;
  onEdit: (contrato: Contrato) => void;
  onDelete: (contratoId: string) => void;
}

export function ContratosTable({ contratos, loading, writeEnabled, onEdit, onDelete }: Props) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
        <p className="text-sm text-gray-400">Cargando contratos...</p>
      </div>
    );
  }

  if (contratos.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
        <p className="text-sm text-gray-400">No hay contratos registrados.</p>
      </div>
    );
  }

  const getInquilinoLabel = (c: Contrato): string => {
    const n = c.inquilinos?.nombre || "";
    const a = c.inquilinos?.apellido || "";
    return `${n} ${a}`.trim() || "—";
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-200">
      {/* Mobile: Cards */}
      <div className="sm:hidden space-y-3 p-4">
        {contratos.map((c) => (
          <div key={String(c.id)} className="bg-white border rounded-lg p-3 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="text-sm font-semibold text-slate-800 truncate">
                  {c.departamentos?.nombre || "—"}
                </div>
                <div className="text-xs text-slate-600 mt-1">{getInquilinoLabel(c)}</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold">{formatMoney(c.monto_mensual)}</div>
                <div className="text-xs text-slate-500">Vence: {c.dia_vencimiento}</div>
              </div>
            </div>

            <div className="mt-3 text-sm text-slate-700 space-y-1">
              <div>
                <span className="text-xs text-gray-400">Inicio</span>
                <div>{formatDate(c.fecha_inicio)}</div>
              </div>
              <div>
                <span className="text-xs text-gray-400">Fin</span>
                <div>{formatDate(c.fecha_fin)}</div>
              </div>
              <div className="pt-1 flex items-center justify-between">
                <span className={getBadgeClasses(c.estados_contrato?.nombre)}>
                  {c.estados_contrato?.nombre || "Desconocido"}
                </span>
                {writeEnabled && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onEdit(c)}
                      className="px-3 py-1 rounded bg-indigo-50 text-indigo-700 text-sm hover:bg-indigo-100 transition-colors"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => onDelete(String(c.id))}
                      className="px-3 py-1 rounded bg-red-50 text-red-600 text-sm hover:bg-red-100 transition-colors"
                    >
                      Eliminar
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop: Table */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-sm min-w-[1000px]">
          <thead className="bg-slate-100 text-slate-600 uppercase text-xs border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 text-center w-10">#</th>
              <th className="px-4 py-3 text-left">Departamento</th>
              <th className="px-4 py-3 text-left">Inquilino</th>
              <th className="px-4 py-3 text-left">Inicio</th>
              <th className="px-4 py-3 text-left">Fin</th>
              <th className="px-4 py-3 text-right">Precio/mes</th>
              <th className="px-4 py-3 text-center">Vence</th>
              <th className="px-4 py-3 text-center">Estado</th>
              {writeEnabled && <th className="px-4 py-3 text-center">Acciones</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {contratos.map((c, idx) => (
              <tr
                key={String(c.id)}
                className="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/60 transition-colors"
              >
                <td className="px-4 py-3 text-center text-slate-400">{idx + 1}</td>
                <td className="px-4 py-3 text-slate-800 font-semibold">{c.departamentos?.nombre || "—"}</td>
                <td className="px-4 py-3 text-slate-700">
                  <span className="inline-flex items-center gap-2">
                    <FileText size={14} className="text-slate-400" />
                    {getInquilinoLabel(c)}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-700">{formatDate(c.fecha_inicio)}</td>
                <td className="px-4 py-3 text-slate-700">{formatDate(c.fecha_fin)}</td>
                <td className="px-4 py-3 text-right font-semibold text-slate-800">
                  {formatMoney(c.monto_mensual)}
                </td>
                <td className="px-4 py-3 text-center text-slate-700">{c.dia_vencimiento}</td>
                <td className="px-4 py-3 text-center">
                  <span className={getBadgeClasses(c.estados_contrato?.nombre)}>
                    {c.estados_contrato?.nombre || "Desconocido"}
                  </span>
                </td>
                {writeEnabled && (
                  <td className="px-4 py-3 text-center">
                    <div className="flex justify-center gap-1">
                      <button
                        onClick={() => onEdit(c)}
                        title="Editar contrato"
                        className={`p-1.5 rounded-md transition-colors ${getActionButtonColor("edit")} ${getActionButtonHoverClass("edit")}`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => onDelete(String(c.id))}
                        title="Eliminar contrato"
                        className={`p-1.5 rounded-md transition-colors ${getActionButtonColor("delete")} ${getActionButtonHoverClass("delete")}`}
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
