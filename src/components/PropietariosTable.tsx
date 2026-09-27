/**
 * Tabla responsiva de propietarios
 * Desktop: tabla HTML
 * Mobile: cards
 */

import { Pencil, Trash2, Building2 } from "lucide-react";
import { formatPhonePE, getStatusBadgeClass, getStatusLabel } from "../lib/propietario-styles";

interface Propietario {
  id: string | number;
  nombre: string;
  dni?: string | null;
  telefono?: string | null;
  correo?: string | null;
  activo?: boolean;
  usuario_id?: string | number | null;
}

interface Props {
  propietarios: Propietario[];
  loading: boolean;
  writeEnabled: boolean;
  onEdit: (propietario: Propietario) => void;
  onDelete: (id: string) => void;
}

export function PropietariosTable({
  propietarios,
  loading,
  writeEnabled,
  onEdit,
  onDelete,
}: Props) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
        <p className="text-sm text-gray-400">Cargando propietarios...</p>
      </div>
    );
  }

  if (propietarios.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
        <p className="text-sm text-gray-400">No hay propietarios registrados.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-200 ring-1 ring-gray-100">
      {/* Mobile: Cards */}
      <div className="sm:hidden space-y-3 p-4">
        {propietarios.map((prop) => (
          <div key={prop.id} className="bg-white border rounded-lg p-3 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="text-sm font-semibold text-slate-800 truncate">{prop.nombre}</div>
                <div className="text-xs text-slate-600 mt-1">{prop.dni ? `DNI: ${prop.dni}` : "—"}</div>
                <div className="text-xs text-slate-600 mt-1">{formatPhonePE(prop.telefono)}</div>
              </div>
              <div className="text-right">
                <div className={`text-xs font-semibold px-2 py-1 rounded ${getStatusBadgeClass(prop.activo)}`}>
                  {getStatusLabel(prop.activo)}
                </div>
                <div className="text-sm text-slate-700 mt-1">{prop.correo || "—"}</div>
              </div>
            </div>

            {writeEnabled && (
              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  onClick={() => onEdit(prop)}
                  className="px-3 py-1 rounded bg-indigo-50 text-indigo-700 text-sm hover:bg-indigo-100 transition-colors"
                >
                  Editar
                </button>
                <button
                  onClick={() => onDelete(String(prop.id))}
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
              <th className="px-4 py-3 text-left">Nombre</th>
              <th className="px-4 py-3 text-left">DNI</th>
              <th className="px-4 py-3 text-left">Teléfono</th>
              <th className="px-4 py-3 text-left">Correo</th>
              <th className="px-4 py-3 text-center">Estado</th>
              {writeEnabled && <th className="px-4 py-3 text-center">Acciones</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {propietarios.map((prop, idx) => (
              <tr
                key={prop.id}
                className="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/60 transition-colors"
              >
                <td className="px-4 py-3 text-center text-slate-400">{idx + 1}</td>
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-800 flex items-center gap-2">
                    <Building2 size={15} className="text-slate-400" />
                    {prop.nombre}
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600">{prop.dni || "—"}</td>
                <td className="px-4 py-3 text-slate-700">{formatPhonePE(prop.telefono)}</td>
                <td className="px-4 py-3 text-slate-700">{prop.correo || "—"}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`text-xs font-semibold px-2 py-1 rounded ${getStatusBadgeClass(prop.activo)}`}>
                    {getStatusLabel(prop.activo)}
                  </span>
                </td>
                {writeEnabled && (
                  <td className="px-4 py-3 text-center">
                    <div className="flex justify-center gap-1">
                      <button
                        onClick={() => onEdit(prop)}
                        title="Editar propietario"
                        className="p-1.5 rounded-md text-indigo-600 hover:bg-indigo-50 transition-colors"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => onDelete(String(prop.id))}
                        title="Eliminar propietario"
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
