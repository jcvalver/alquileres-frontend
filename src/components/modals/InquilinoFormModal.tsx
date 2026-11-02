import { useEffect } from "react";
import { X } from "lucide-react";

interface PropietarioOption {
  id: string | number;
  nombre: string;
  correo?: string | null;
}

interface Props {
  isOpen: boolean;
  isEditing: boolean;
  form: {
    nombre: string;
    apellido: string;
    dni: string;
    telefono: string;
    correo: string;
    direccion: string;
    propietario_id: string;
    activo: boolean;
  };
  errors: Record<string, string>;
  saving: boolean;
  propietarios: PropietarioOption[];
  userRole: string;
  firstInputRef: React.RefObject<HTMLInputElement | null>;
  onClose: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function InquilinoFormModal({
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
  if (!isOpen) return null;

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
            {isEditing ? "Editar inquilino" : "Nuevo inquilino"}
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
          {/* Sección: Datos Personales */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">📝 Datos Personales</h3>
            
            {/* Nombre */}
            <div className="mb-4">
              <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                Nombre <span className="text-red-400">*</span>
              </label>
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
              <p className="mt-1 text-[11px] text-gray-400">
                {form.nombre.length}/100
              </p>
              {errors.nombre && (
                <p className="mt-1 text-xs text-red-600">{errors.nombre}</p>
              )}
            </div>

            {/* Grupo: DNI + Teléfono */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                  DNI <span className="text-red-400">*</span>
                </label>
                <input
                  name="dni"
                  type="text"
                  value={form.dni}
                  onChange={onChange}
                  inputMode="numeric"
                  maxLength={8}
                  pattern="[0-9]{8}"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  required
                />
                <p className="mt-1 text-xs text-gray-500">8 dígitos (ej: 12345678)</p>
                {errors.dni && (
                  <p className="mt-1 text-xs text-red-600">{errors.dni}</p>
                )}
              </div>

              <div>
                <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                  Teléfono <span className="text-red-400">*</span>
                </label>
                <input
                  name="telefono"
                  type="text"
                  value={form.telefono}
                  onChange={onChange}
                  inputMode="numeric"
                  maxLength={9}
                  pattern="[0-9]{9}"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  required
                />
                <p className="mt-1 text-xs text-gray-500">9 dígitos (ej: 987654321)</p>
                {errors.telefono && (
                  <p className="mt-1 text-xs text-red-600">{errors.telefono}</p>
                )}
              </div>
            </div>
          </div>

          {/* Sección: Contacto */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">📧 Contacto</h3>
            <div>
              <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                Email <span className="text-red-400">*</span>
              </label>
              <input
                name="correo"
                type="email"
                value={form.correo}
                onChange={onChange}
                maxLength={100}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                required
              />
              <p className="mt-1 text-[11px] text-gray-400">{form.correo.length}/100</p>
              {errors.correo && (
                <p className="mt-1 text-xs text-red-600">{errors.correo}</p>
              )}
            </div>
          </div>

          {/* Sección: Ubicación */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">📍 Ubicación</h3>
            <div>
              <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                Dirección <span className="text-red-400">*</span>
              </label>
              <input
                name="direccion"
                type="text"
                value={form.direccion}
                onChange={onChange}
                maxLength={100}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                required
              />
              <p className="mt-1 text-[11px] text-gray-400">
                {form.direccion.length}/100
              </p>
              {errors.direccion && (
                <p className="mt-1 text-xs text-red-600">{errors.direccion}</p>
              )}
            </div>
          </div>

          {/* Sección: Gestión (solo admin) */}
          {userRole === "admin" && (
            <div className="border-t pt-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">⚙️ Gestión</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                    Propietario <span className="text-red-400">*</span>
                  </label>
                  <select
                    name="propietario_id"
                    value={form.propietario_id}
                    onChange={onChange}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  >
                    <option value="">Selecciona un propietario</option>
                    {propietarios.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {p.nombre}
                        {p.correo ? ` - ${p.correo}` : ""}
                      </option>
                    ))}
                  </select>
                  {errors.propietario_id && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.propietario_id}
                    </p>
                  )}
                  {propietarios.length === 0 && (
                    <p className="text-xs text-gray-400 mt-1">
                      No hay propietarios disponibles.
                    </p>
                  )}
                  {isEditing && (
                    <p className="text-xs text-amber-600 mt-1">
                      ⚠ El cambio de propietario solo se permite si no hay contratos
                      activos.
                    </p>
                  )}
                </div>

                <div className="flex items-end">
                  <label className="flex items-center gap-2 cursor-pointer pb-2">
                    <input
                      name="activo"
                      type="checkbox"
                      checked={form.activo}
                      onChange={onChange}
                      className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-sm font-medium text-gray-700">Activo</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Botones */}
          <div className="flex justify-end gap-3 pt-4 border-t">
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
