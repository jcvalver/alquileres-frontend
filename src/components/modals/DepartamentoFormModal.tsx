import { useEffect } from "react";


interface Departamento {
  id?: string;
  nombre: string;
  direccion: string;
  descripcion: string;
  precio_mensual: number | undefined;
  estado?: string;
  propietario_id?: string;
}

type FormErrors = Partial<Record<keyof Departamento, string>>;

interface Props {
  isOpen: boolean;
  isEditing: boolean;
  form: Departamento;
  errors: FormErrors;
  saving: boolean;
  propietarios: Array<{ id: string | number; nombre: string }>;
  userRole: string;
  firstInputRef: React.RefObject<HTMLInputElement>;
  onClose: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
}

export function DepartamentoFormModal({
  isOpen,
  isEditing,
  form,
  errors,
  saving,
  propietarios,
  userRole,
  firstInputRef,
  onClose,
  onChange,
  onSubmit,
}: Props) {
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        firstInputRef.current?.focus();
      }, 180);
      return () => clearTimeout(timer);
    }
  }, [isOpen, firstInputRef]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-lg shadow-lg w-full max-w-lg p-6 z-10 max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          {isEditing ? "Editar departamento" : "Nuevo departamento"}
        </h2>

        <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4">
          {!isEditing && userRole === "admin" && (
            <div>
              <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                Propietario <span className="text-red-400">*</span>
              </label>
              <select
                name="propietario_id"
                value={form.propietario_id || ""}
                onChange={onChange}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                required
              >
                <option value="">Selecciona un propietario</option>
                {propietarios.map((p) => (
                  <option key={String(p.id)} value={String(p.id)}>
                    {p.nombre}
                  </option>
                ))}
              </select>
              {errors.propietario_id && (
                <p className="mt-1 text-xs text-red-600">{errors.propietario_id}</p>
              )}
              {propietarios.length === 0 && (
                <p className="text-xs text-gray-400 mt-1">No hay propietarios disponibles.</p>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Nombre</label>
            <input
              ref={firstInputRef}
              name="nombre"
              type="text"
              value={form.nombre}
              onChange={onChange}
              maxLength={100}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              required
            />
            <p className="mt-1 text-[11px] text-gray-400">{form.nombre.length}/100</p>
            {errors.nombre && <p className="mt-1 text-xs text-red-600">{errors.nombre}</p>}
          </div>

          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Dirección</label>
            <input
              name="direccion"
              type="text"
              value={form.direccion}
              onChange={onChange}
              maxLength={100}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              required
            />
            <p className="mt-1 text-[11px] text-gray-400">{form.direccion.length}/100</p>
            {errors.direccion && <p className="mt-1 text-xs text-red-600">{errors.direccion}</p>}
          </div>

          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Descripción</label>
            <textarea
              name="descripcion"
              value={form.descripcion}
              onChange={onChange}
              maxLength={200}
              rows={3}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none"
            />
            <p className="mt-1 text-[11px] text-gray-400">{form.descripcion.length}/200</p>
            {errors.descripcion && <p className="mt-1 text-xs text-red-600">{errors.descripcion}</p>}
          </div>

          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Precio mensual (PEN)</label>
            <input
              name="precio_mensual"
              type="number"
              min="0"
              step="0.01"
              value={form.precio_mensual ?? ""}
              onChange={onChange}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              required
            />
            {errors.precio_mensual && <p className="mt-1 text-xs text-red-600">{errors.precio_mensual}</p>}
          </div>

          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Estado</label>
            <select
              name="estado"
              value={form.estado || "disponible"}
              onChange={onChange}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              <option value="disponible">Disponible</option>
              <option value="ocupado">Ocupado</option>
              <option value="mantenimiento">Mantenimiento</option>
              <option value="inactivo">Inactivo</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-lg border text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {saving ? "Guardando..." : isEditing ? "Actualizar" : "Crear"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
