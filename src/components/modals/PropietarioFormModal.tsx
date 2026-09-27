/**
 * Modal para crear/editar propietarios
 * Renderización condicional (sin animaciones)
 */

interface FormData {
  nombre: string;
  dni: string;
  telefono: string;
  correo: string;
  activo: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

interface Props {
  isOpen: boolean;
  isEditing: boolean;
  form: FormData;
  errors: FormErrors;
  saving: boolean;
  firstInputRef: React.RefObject<HTMLInputElement | null>;
  onClose: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function PropietarioFormModal({
  isOpen,
  isEditing,
  form,
  errors,
  saving,
  firstInputRef,
  onClose,
  onChange,
  onSubmit,
}: Props) {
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
          {isEditing ? "Editar propietario" : "Nuevo propietario"}
        </h2>

        <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4">
          {/* Nombre */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              Nombre <span className="text-red-400">*</span>
            </label>
            <input
              ref={firstInputRef}
              name="nombre"
              type="text"
              value={form.nombre}
              onChange={onChange}
              maxLength={150}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              required
            />
            <p className="mt-1 text-[11px] text-gray-400">{form.nombre.length}/150</p>
            {errors.nombre && <p className="mt-1 text-xs text-red-600">{errors.nombre}</p>}
          </div>

          {/* DNI */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              DNI <span className="text-gray-400 text-[11px] font-normal">(8 dígitos, opcional)</span>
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
            />
            {errors.dni && <p className="mt-1 text-xs text-red-600">{errors.dni}</p>}
          </div>

          {/* Teléfono */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              Teléfono <span className="text-gray-400 text-[11px] font-normal">(9 dígitos, opcional)</span>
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
            {errors.telefono && <p className="mt-1 text-xs text-red-600">{errors.telefono}</p>}
          </div>

          {/* Correo */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              Correo <span className="text-gray-400 text-[11px] font-normal">(opcional)</span>
            </label>
            <input
              name="correo"
              type="email"
              value={form.correo}
              onChange={onChange}
              maxLength={150}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            {errors.correo && <p className="mt-1 text-xs text-red-600">{errors.correo}</p>}
          </div>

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

          {/* Buttons */}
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
