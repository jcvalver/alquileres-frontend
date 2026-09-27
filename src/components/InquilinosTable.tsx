import { Pencil, Trash2, UserRound } from "lucide-react";
import {
  getBadgeClasses,
  getActionButtonColor,
  getActionButtonHoverClass,
  formatPhonePE,
} from "../lib/inquilino-styles";

interface Inquilino {
  id: string | number;
  nombre: string;
  apellido?: string | null;
  dni: string;
  telefono?: string | null;
  correo?: string | null;
  direccion?: string | null;
  usuario_id?: string | number | null;
  propietario_id?: string | number | null;
  activo?: boolean;
}

interface InquilinosTableProps {
  inquilinos: Inquilino[];
  loading: boolean;
  writeEnabled: boolean;
  onEdit: (inquilino: Inquilino) => void;
  onDelete: (inquilinoId: string) => void;
}

function displayName(inq: Inquilino): string {
  return `${inq.nombre}${inq.apellido ? ` ${inq.apellido}` : ""}`;
}

export function InquilinosTable({
  inquilinos,
  loading,
  writeEnabled,
  onEdit,
  onDelete,
}: InquilinosTableProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-md border border-gray-200 ring-1 ring-gray-100">
        <p className="text-sm text-gray-400 p-6">Cargando inquilinos...</p>
      </div>
    );
  }

  if (inquilinos.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md border border-gray-200 ring-1 ring-gray-100">
        <p className="text-sm text-gray-400 p-6">
          No hay inquilinos registrados.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-200 ring-1 ring-gray-100">
      {/* Mobile: cards */}
      <div className="sm:hidden p-4 space-y-3">
        {inquilinos.map((inq) => (
          <div
            key={inq.id}
            className="bg-white border rounded-lg p-3 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="text-sm font-semibold text-slate-800 truncate">
                  {displayName(inq)}
                </div>
                <div className="text-xs text-slate-600 mt-1">DNI: {inq.dni}</div>
                <div className="text-xs text-slate-600 mt-1">
                  {formatPhonePE(inq.telefono)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold">{inq.correo || "—"}</div>
                <div className="text-xs text-slate-500 mt-1">
                  {inq.direccion || "—"}
                </div>
              </div>
            </div>

            {writeEnabled && (
              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  onClick={() => onEdit(inq)}
                  className="px-3 py-1 rounded bg-indigo-50 text-indigo-700 text-sm"
                >
                  Editar
                </button>
                <button
                  onClick={() => onDelete(String(inq.id))}
                  className="px-3 py-1 rounded bg-red-50 text-red-600 text-sm"
                >
                  Eliminar
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Desktop/tablet: table */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-sm min-w-[900px]">
          <thead className="bg-slate-100 text-slate-600 uppercase text-xs border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 text-center w-10">#</th>
              <th className="px-4 py-3 text-left">Nombre</th>
              <th className="px-4 py-3 text-left">DNI</th>
              <th className="px-4 py-3 text-left">Teléfono</th>
              <th className="px-4 py-3 text-left">Correo</th>
              <th className="px-4 py-3 text-left">Dirección</th>
              <th className="px-4 py-3 text-center">Estado</th>
              {writeEnabled && (
                <th className="px-4 py-3 text-center">Acciones</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {inquilinos.map((inq, idx) => (
              <tr
                key={inq.id}
                className="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/60 transition-colors"
              >
                <td className="px-4 py-3 text-center text-slate-400">
                  {idx + 1}
                </td>
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-800 flex items-center gap-2">
                    <UserRound size={15} className="text-slate-400" />
                    {displayName(inq)}
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600">{inq.dni}</td>
                <td className="px-4 py-3 text-slate-700">
                  {formatPhonePE(inq.telefono)}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {inq.correo || "—"}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {inq.direccion || "—"}
                </td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={`text-xs font-semibold px-2 py-1 rounded ${getBadgeClasses(
                      inq.activo ?? true
                    )}`}
                  >
                    {inq.activo ? "Activo" : "Inactivo"}
                  </span>
                </td>
                {writeEnabled && (
                  <td className="px-4 py-3 text-center">
                    <div className="flex justify-center gap-1">
                      {/* Edit Button */}
                      <button
                        onClick={() => onEdit(inq)}
                        title="Editar inquilino"
                        className={`p-1.5 rounded-md ${getActionButtonColor("edit")} ${getActionButtonHoverClass("edit")} transition-colors`}
                      >
                        <Pencil size={15} />
                      </button>
                      {/* Delete Button */}
                      <button
                        onClick={() => onDelete(String(inq.id))}
                        title="Eliminar inquilino"
                        className={`p-1.5 rounded-md ${getActionButtonColor("delete")} ${getActionButtonHoverClass("delete")} transition-colors`}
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
