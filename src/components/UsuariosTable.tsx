import { Pencil, Trash2, UserRound, Key } from "lucide-react";
import {
  getBadgeClasses,
  getRolLabel,
  getStatusLabel,
  getActionButtonColor,
  getActionButtonHoverClass,
} from "../lib/usuario-styles";

interface Usuario {
  id: string | number;
  nombre: string;
  email: string;
  rol: string;
  activo?: boolean;
  creado_en?: string;
  inquilino_id?: string | number | null;
  propietario_id?: string | number | null;
}

interface UsuariosTableProps {
  usuarios: Usuario[];
  loading: boolean;
  onEdit: (usuario: Usuario) => void;
  onDelete: (usuarioId: string) => void;
  onChangePassword: (usuarioId: string) => void;
}

export function UsuariosTable({
  usuarios,
  loading,
  onEdit,
  onDelete,
  onChangePassword,
}: UsuariosTableProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-md border border-gray-200 ring-1 ring-gray-100">
        <p className="text-sm text-gray-400 p-6">Cargando usuarios...</p>
      </div>
    );
  }

  if (usuarios.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-md border border-gray-200 ring-1 ring-gray-100">
        <p className="text-sm text-gray-400 p-6">No hay usuarios registrados.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-md border border-gray-200 ring-1 ring-gray-100">
      {/* Desktop/Tablet View */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-sm min-w-[900px]">
          <thead className="bg-slate-100 text-slate-600 uppercase text-xs border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 text-center w-10">#</th>
              <th className="px-4 py-3 text-left">Nombre</th>
              <th className="px-4 py-3 text-left">Email</th>
              <th className="px-4 py-3 text-center">Rol</th>
              <th className="px-4 py-3 text-center">Estado</th>
              <th className="px-4 py-3 text-center">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {usuarios.map((u, idx) => (
              <tr
                key={u.id}
                className="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/60 transition-colors"
              >
                <td className="px-4 py-3 text-center text-slate-400">{idx + 1}</td>
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-800 flex items-center gap-2">
                    <UserRound size={15} className="text-slate-400" />
                    {u.nombre}
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600">{u.email}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`text-xs font-semibold px-2 py-1 rounded ${getBadgeClasses("rol", u.rol)}`}>
                    {getRolLabel(u.rol)}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <span className={`text-xs font-semibold px-2 py-1 rounded ${getBadgeClasses("status", u.activo ?? true)}`}>
                    {getStatusLabel(u.activo ?? true)}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <div className="flex justify-center gap-1">
                    {/* Edit Button */}
                    <button
                      onClick={() => onEdit(u)}
                      title="Editar usuario"
                      className={`p-1.5 rounded-md ${getActionButtonColor("edit")} ${getActionButtonHoverClass("edit")} transition-colors`}
                    >
                      <Pencil size={15} />
                    </button>
                    {/* Change Password Button */}
                    <button
                      onClick={() => onChangePassword(String(u.id))}
                      title="Cambiar contraseña"
                      className={`p-1.5 rounded-md ${getActionButtonColor("password")} ${getActionButtonHoverClass("password")} transition-colors`}
                    >
                      <Key size={15} />
                    </button>
                    {/* Delete Button */}
                    <button
                      onClick={() => onDelete(String(u.id))}
                      title="Eliminar usuario"
                      className={`p-1.5 rounded-md ${getActionButtonColor("delete")} ${getActionButtonHoverClass("delete")} transition-colors`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile View - Cards */}
      <div className="sm:hidden p-4 space-y-3">
        {usuarios.map((u) => (
          <div key={u.id} className="bg-white border rounded-lg p-3 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                {/* Usuario Name */}
                <div className="text-sm font-semibold text-slate-800">{u.nombre}</div>
                {/* Email */}
                <div className="text-xs text-slate-600 mt-1">{u.email}</div>
                {/* Badges */}
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  <span className={`text-xs font-semibold px-2 py-1 rounded ${getBadgeClasses("rol", u.rol)}`}>
                    {getRolLabel(u.rol)}
                  </span>
                  <span className={`text-xs font-semibold px-2 py-1 rounded ${getBadgeClasses("status", u.activo ?? true)}`}>
                    {getStatusLabel(u.activo ?? true)}
                  </span>
                </div>
              </div>
            </div>
            {/* Mobile Action Buttons */}
            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                onClick={() => onEdit(u)}
                className="px-3 py-1 rounded bg-indigo-50 text-indigo-700 text-sm font-medium hover:bg-indigo-100 transition-colors"
              >
                Editar
              </button>
              <button
                onClick={() => onChangePassword(String(u.id))}
                className="px-3 py-1 rounded bg-amber-50 text-amber-700 text-sm font-medium hover:bg-amber-100 transition-colors"
              >
                Contraseña
              </button>
              <button
                onClick={() => onDelete(String(u.id))}
                className="px-3 py-1 rounded bg-red-50 text-red-600 text-sm font-medium hover:bg-red-100 transition-colors"
              >
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
