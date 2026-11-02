import { useEffect } from "react";
import { X } from "lucide-react";

interface FormData {
  departamento_id: string;
  inquilino_id: string;
  fecha_inicio: string;
  fecha_fin: string;
  monto_mensual: string;
  dia_vencimiento: string;
  estado: string;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

interface DepartamentoOption {
  id: string | number;
  nombre: string;
  precio_mensual: number | string;
}

interface InquilinoOption {
  id: string | number;
  nombre: string;
  apellido?: string | null;
}

interface Props {
  isOpen: boolean;
  isEditing: boolean;
  form: FormData;
  errors: FormErrors;
  saving: boolean;
  departamentos: DepartamentoOption[];
  inquilinos: InquilinoOption[];
  firstInputRef: React.RefObject<HTMLSelectElement | null>;
  onClose: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function ContratoFormModal({
  isOpen,
  isEditing,
  form,
  errors,
  saving,
  departamentos,
  inquilinos,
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
            {isEditing ? "Editar contrato" : "Nuevo contrato"}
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
            {/* Sección: Datos de Contrato */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">📝 Datos de Contrato</h3>

              {/* Grupo 1: Departamento + Inquilino */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                {/* Departamento */}
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                    Departamento <span className="text-red-400">*</span>
                  </label>
                  <select
                    ref={firstInputRef}
                    name="departamento_id"
                    value={form.departamento_id}
                    onChange={onChange}
                    className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                      errors.departamento_id ? "border-red-500" : "border-gray-300"
                    }`}
                    required={!isEditing}
                    disabled={isEditing}
                  >
                    <option value="">Selecciona un departamento</option>
                    {departamentos.map((d) => (
                      <option key={d.id} value={String(d.id)}>
                        {d.nombre}
                      </option>
                    ))}
                  </select>
                  {isEditing && <p className="mt-1 text-xs text-gray-400">No se puede cambiar en edición.</p>}
                  {errors.departamento_id && <p className="mt-1 text-xs text-red-600">{errors.departamento_id}</p>}
                </div>

                {/* Inquilino */}
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                    Inquilino <span className="text-red-400">*</span>
                  </label>
                  <select
                    name="inquilino_id"
                    value={form.inquilino_id}
                    onChange={onChange}
                    className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                      errors.inquilino_id ? "border-red-500" : "border-gray-300"
                    }`}
                    required={!isEditing}
                    disabled={isEditing}
                  >
                    <option value="">Selecciona un inquilino</option>
                    {inquilinos.map((i) => (
                      <option key={i.id} value={String(i.id)}>
                        {`${i.nombre}${i.apellido ? ` ${i.apellido}` : ""}`}
                      </option>
                    ))}
                  </select>
                  {isEditing && <p className="mt-1 text-xs text-gray-400">No se puede cambiar en edición.</p>}
                  {errors.inquilino_id && <p className="mt-1 text-xs text-red-600">{errors.inquilino_id}</p>}
                </div>
              </div>

              {/* Grupo 2: Fecha Inicio + Fecha Fin */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Fecha Inicio */}
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                    Fecha inicio <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="date"
                    name="fecha_inicio"
                    value={form.fecha_inicio}
                    onChange={onChange}
                    className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                      errors.fecha_inicio ? "border-red-500" : "border-gray-300"
                    }`}
                    required
                  />
                  {errors.fecha_inicio && <p className="mt-1 text-xs text-red-600">{errors.fecha_inicio}</p>}
                </div>

                {/* Fecha Fin */}
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                    Fecha fin
                  </label>
                  <input
                    type="date"
                    name="fecha_fin"
                    value={form.fecha_fin}
                    onChange={onChange}
                    className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                      errors.fecha_fin ? "border-red-500" : "border-gray-300"
                    }`}
                  />
                  {errors.fecha_fin && <p className="mt-1 text-xs text-red-600">{errors.fecha_fin}</p>}
                </div>
              </div>
            </div>

            {/* Sección: Términos Financieros */}
            <div className="border-t pt-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">💰 Términos Financieros</h3>

              {/* Grupo 3: Monto Mensual + Día Vencimiento */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                {/* Monto Mensual */}
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                    Precio mensual (PEN) <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-gray-400 font-medium pointer-events-none">S/</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      name="monto_mensual"
                      value={form.monto_mensual}
                      onChange={onChange}
                      placeholder="0.00"
                      maxLength={12}
                      className={`w-full pl-8 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                        errors.monto_mensual ? "border-red-500" : "border-gray-300"
                      }`}
                      required
                    />
                  </div>
                  {errors.monto_mensual && <p className="mt-1 text-xs text-red-600">{errors.monto_mensual}</p>}
                  <p className="mt-1 text-xs text-gray-500">Máximo 2 decimales</p>
                </div>

                {/* Día Vencimiento */}
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                    Día de vencimiento (1-31) <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    name="dia_vencimiento"
                    value={form.dia_vencimiento}
                    onChange={onChange}
                    maxLength={2}
                    placeholder="5"
                    className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                      errors.dia_vencimiento ? "border-red-500" : "border-gray-300"
                    }`}
                    required
                  />
                  <p className="mt-1 text-xs text-gray-500">Entre 1 y 31 (ej: 15)</p>
                  {errors.dia_vencimiento && <p className="mt-1 text-xs text-red-600">{errors.dia_vencimiento}</p>}
                </div>
              </div>

              {/* Estado */}
              <div>
                <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                  Estado
                </label>
                <select
                  name="estado"
                  value={form.estado}
                  onChange={onChange}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  required
                >
                  <option value="activo">Activo</option>
                  <option value="vencido">Vencido</option>
                  <option value="finalizado">Finalizado</option>
                </select>
              </div>
            </div>

            {/* Buttons */}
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
