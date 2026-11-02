import { useEffect } from "react";
import { X } from "lucide-react";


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
  // Focus management
  useEffect(() => {
    if (isOpen && firstInputRef.current) {
      let timeoutId: ReturnType<typeof setTimeout>;
      const rafId = requestAnimationFrame(() => {
        timeoutId = setTimeout(() => firstInputRef.current?.focus(), 180);
      });
      return () => {
        cancelAnimationFrame(rafId);
        if (timeoutId) clearTimeout(timeoutId);
      };
    }
  }, [isOpen, firstInputRef]);

  // Scroll lock
  useEffect(() => {
    if (isOpen) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      document.body.style.paddingRight = `${scrollbarWidth}px`;
      return () => {
        document.body.style.overflow = "";
        document.body.style.paddingRight = "";
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-800">
            {isEditing ? "Editar departamento" : "Nuevo departamento"}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            type="button"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4">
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

          {/* Sección: Datos Básicos */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">📝 Datos Básicos</h3>

            {/* Grupo 1: Nombre + Dirección */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Nombre (Alias) <span className="text-red-400">*</span></label>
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
                <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Dirección <span className="text-red-400">*</span></label>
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
            </div>

            {/* Descripción (Full Width) */}
            <div className="mb-4">
              <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Descripción <span className="text-red-400">*</span></label>
              <textarea
                name="descripcion"
                value={form.descripcion}
                onChange={onChange}
                maxLength={200}
                rows={3}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none"
                required
              />
              <p className="mt-1 text-[11px] text-gray-400">{form.descripcion.length}/200</p>
              {errors.descripcion && <p className="mt-1 text-xs text-red-600">{errors.descripcion}</p>}
            </div>

            {/* Precio + Estado */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Precio mensual (PEN) <span className="text-red-400">*</span></label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400 font-medium pointer-events-none">S/</span>
                  <input
                    name="precio_mensual"
                    type="text"
                    inputMode="decimal"
                    value={form.precio_mensual ?? ""}
                    onChange={onChange}
                    placeholder="0.00"
                    maxLength={12}
                    className="w-full pl-8 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  />
                </div>
                {errors.precio_mensual && <p className="mt-1 text-xs text-red-600">{errors.precio_mensual}</p>}
                <p className="mt-1 text-xs text-gray-500">Máximo 2 decimales</p>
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
            </div>
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3 pt-2 border-t">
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
