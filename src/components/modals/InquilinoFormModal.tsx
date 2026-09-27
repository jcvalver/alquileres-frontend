import { useEffect } from "react";

interface PropietarioOption {
  id: string | number;
  nombre: string;
  correo?: string | null;
}

interface InquilinoFormModalProps {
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
}: InquilinoFormModalProps) {
  if (!isOpen) return null;

  // Focus management
  useEffect(() => {
    if (isOpen && firstInputRef.current) {
      requestAnimationFrame(() => {
        const timeoutId = setTimeout(() => firstInputRef.current?.focus(), 180);
        return () => clearTimeout(timeoutId);
      });
    }
  }, [isOpen, firstInputRef]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-lg p-6 z-10 max-h-[90vh] overflow-y-auto">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          {isEditing ? "Editar inquilino" : "Nuevo inquilino"}
        </h2>

        <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4">
          {/* Nombre */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              Nombre
            </label>
            <input
              ref={firstInputRef}
              name="nombre"
              type="text"
              value={form.nombre}
              onChange={onChange}
              maxLength={50}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              required
            />
            <p className="mt-1 text-[11px] text-gray-400">
              {form.nombre.length}/50
            </p>
            {errors.nombre && (
              <p className="mt-1 text-xs text-red-600">{errors.nombre}</p>
            )}
          </div>

          {/* Apellido */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              Apellido
            </label>
            <input
              name="apellido"
              type="text"
              value={form.apellido}
              onChange={onChange}
              maxLength={50}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <p className="mt-1 text-[11px] text-gray-400">
              {form.apellido.length}/50
            </p>
            {errors.apellido && (
              <p className="mt-1 text-xs text-red-600">{errors.apellido}</p>
            )}
          </div>

          {/* DNI */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              DNI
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
            {errors.dni && (
              <p className="mt-1 text-xs text-red-600">{errors.dni}</p>
            )}
          </div>

          {/* Teléfono */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              Teléfono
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
            />
            {errors.telefono && (
              <p className="mt-1 text-xs text-red-600">{errors.telefono}</p>
            )}
          </div>

          {/* Correo */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              Correo
            </label>
            <input
              name="correo"
              type="email"
              value={form.correo}
              onChange={onChange}
              maxLength={80}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            {errors.correo && (
              <p className="mt-1 text-xs text-red-600">{errors.correo}</p>
            )}
          </div>

          {/* Dirección */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              Dirección
            </label>
            <input
              name="direccion"
              type="text"
              value={form.direccion}
              onChange={onChange}
              maxLength={100}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <p className="mt-1 text-[11px] text-gray-400">
              {form.direccion.length}/100
            </p>
            {errors.direccion && (
              <p className="mt-1 text-xs text-red-600">{errors.direccion}</p>
            )}
          </div>

          {/* Propietario (solo admin) */}
          {userRole === "admin" && (
            <div>
              <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                Propietario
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
          )}

          {/* Activo */}
          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                name="activo"
                type="checkbox"
                checked={form.activo}
                onChange={onChange}
                className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700">Activo</span>
            </label>
          </div>

          {/* Botones */}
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
