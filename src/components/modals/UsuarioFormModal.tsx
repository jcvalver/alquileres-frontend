import { useRef, useEffect } from "react";
import { Eye, EyeOff } from "lucide-react";

interface PropietarioOption {
  id: string | number;
  nombre: string;
  apellido?: string | null;
  correo?: string | null;
  dni?: string;
  usuario_id?: string | number | null;
}

interface UsuarioFormModalProps {
  isOpen: boolean;
  isEditing: boolean;
  form: {
    nombre: string;
    email: string;
    password: string;
    confirm_password: string;
    rol: string;
    inquilino_id: string;
    propietario_id: string;
    activo: boolean;
  };
  errors: Record<string, string>;
  saving: boolean;
  showPassword: boolean;
  showConfirmPasswordCreate: boolean;
  inquilinosDisponibles: PropietarioOption[];
  propietarios: PropietarioOption[];
  firstInputRef: React.RefObject<HTMLInputElement | null>;
  onClose: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  onTogglePassword: () => void;
  onToggleConfirmPassword: () => void;
}

export function UsuarioFormModal({
  isOpen,
  isEditing,
  form,
  errors,
  saving,
  showPassword,
  showConfirmPasswordCreate,
  inquilinosDisponibles,
  propietarios,
  firstInputRef,
  onClose,
  onChange,
  onSubmit,
  onTogglePassword,
  onToggleConfirmPassword,
}: UsuarioFormModalProps) {
  // Sincronizar focus con animación de apertura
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

  if (!isOpen) return null;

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
          {isEditing ? "Editar usuario" : "Nuevo usuario"}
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
              maxLength={100}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              required
            />
            {errors.nombre && <p className="mt-1 text-xs text-red-600">{errors.nombre}</p>}
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              Email
            </label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={onChange}
              maxLength={120}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              required
            />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
          </div>

          {/* Rol */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              Rol
            </label>
            <select
              name="rol"
              value={form.rol}
              onChange={onChange}
              disabled={!!isEditing}
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                isEditing ? "bg-gray-100 text-gray-500 cursor-not-allowed" : ""
              }`}
            >
              <option value="admin">Admin</option>
              <option value="propietario">Propietario</option>
              <option value="inquilino">Inquilino</option>
            </select>
            {isEditing && (
              <p className="text-xs text-gray-500 mt-1">
                ℹ️ El rol no se puede cambiar una vez creado el usuario
              </p>
            )}
          </div>

          {/* Vincular Inquilino (si es inquilino) */}
          {form.rol === "inquilino" && (
            <div>
              <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                Vincular Inquilino
              </label>
              {!isEditing && inquilinosDisponibles.filter((i) => !i.usuario_id).length === 0 ? (
                <>
                  <select
                    name="inquilino_id"
                    value={form.inquilino_id}
                    onChange={onChange}
                    disabled
                    className="w-full border rounded-lg px-3 py-2 text-sm bg-gray-100 text-gray-500 cursor-not-allowed focus:outline-none"
                  >
                    <option value="">No hay inquilinos disponibles</option>
                  </select>
                  <p className="text-xs text-amber-600 mt-1">
                    ⚠️ Todos los inquilinos existentes ya están vinculados. Crea uno nuevo en el
                    módulo de Inquilinos.
                  </p>
                </>
              ) : (
                <>
                  <select
                    name="inquilino_id"
                    value={form.inquilino_id}
                    onChange={onChange}
                    disabled={!!isEditing}
                    className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                      isEditing ? "bg-gray-100 text-gray-500 cursor-not-allowed" : ""
                    }`}
                  >
                    <option value="">Selecciona un inquilino...</option>
                    {inquilinosDisponibles.map((i) => (
                      (!isEditing && !i.usuario_id) || isEditing ? (
                        <option key={i.id} value={String(i.id)}>
                          {i.nombre}
                          {i.correo ? ` - ${i.correo}` : ""}
                        </option>
                      ) : null
                    ))}
                  </select>
                  {isEditing && (
                    <p className="text-xs text-gray-500 mt-1">
                      ℹ️ La vinculación no se puede cambiar una vez creado el usuario
                    </p>
                  )}
                </>
              )}
              {errors.inquilino_id && (
                <p className="mt-1 text-xs text-red-600">{errors.inquilino_id}</p>
              )}
            </div>
          )}

          {/* Vincular Propietario (si es propietario) */}
          {form.rol === "propietario" && (
            <div>
              <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                Vincular Propietario
              </label>
              {!isEditing && propietarios.filter((p) => !p.usuario_id).length === 0 ? (
                <>
                  <select
                    name="propietario_id"
                    value={form.propietario_id}
                    onChange={onChange}
                    disabled
                    className="w-full border rounded-lg px-3 py-2 text-sm bg-gray-100 text-gray-500 cursor-not-allowed focus:outline-none"
                  >
                    <option value="">No hay propietarios disponibles</option>
                  </select>
                  <p className="text-xs text-amber-600 mt-1">
                    ⚠️ Todos los propietarios existentes ya están vinculados. Crea uno nuevo en el
                    módulo de Propietarios.
                  </p>
                </>
              ) : (
                <>
                  <select
                    name="propietario_id"
                    value={form.propietario_id}
                    onChange={onChange}
                    disabled={!!isEditing}
                    className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                      isEditing ? "bg-gray-100 text-gray-500 cursor-not-allowed" : ""
                    }`}
                  >
                    <option value="">Selecciona un propietario...</option>
                    {propietarios.map((p) => (
                      (!isEditing && !p.usuario_id) || isEditing ? (
                        <option key={p.id} value={String(p.id)}>
                          {p.nombre}
                          {p.correo ? ` - ${p.correo}` : ""}
                        </option>
                      ) : null
                    ))}
                  </select>
                  {isEditing && (
                    <p className="text-xs text-gray-500 mt-1">
                      ℹ️ La vinculación no se puede cambiar una vez creado el usuario
                    </p>
                  )}
                </>
              )}
              {errors.propietario_id && (
                <p className="mt-1 text-xs text-red-600">{errors.propietario_id}</p>
              )}
            </div>
          )}

          {/* Estado Activo */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="activo"
              name="activo"
              checked={form.activo}
              onChange={onChange}
              className="w-4 h-4 rounded border-gray-300"
            />
            <label htmlFor="activo" className="text-sm text-gray-700">
              Activo
            </label>
          </div>

          {/* Password Fields (solo en CREATE) */}
          {!isEditing && (
            <>
              <div>
                <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                  Contraseña
                </label>
                <div className="relative">
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={onChange}
                    maxLength={30}
                    placeholder="Mayús, minús, número y carácter especial"
                    className="w-full border rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  />
                  <button
                    type="button"
                    onClick={onTogglePassword}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
              </div>

              <div>
                <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                  Confirmar Contraseña
                </label>
                <div className="relative">
                  <input
                    name="confirm_password"
                    type={showConfirmPasswordCreate ? "text" : "password"}
                    value={form.confirm_password}
                    onChange={onChange}
                    maxLength={30}
                    className="w-full border rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  />
                  <button
                    type="button"
                    onClick={onToggleConfirmPassword}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showConfirmPasswordCreate ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.confirm_password && (
                  <p className="mt-1 text-xs text-red-600">{errors.confirm_password}</p>
                )}
              </div>
            </>
          )}

          {/* Botones */}
          <div className="flex justify-end gap-3 pt-4">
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
