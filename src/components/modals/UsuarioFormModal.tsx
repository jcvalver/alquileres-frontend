import { useEffect } from "react";
import { Eye, EyeOff, X } from "lucide-react";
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 "
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-gray-800">
            {isEditing ? "Editar usuario" : "Nuevo usuario"}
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
          {/* Sección: Datos Básicos */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">📝 Datos Básicos</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  maxLength={100}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  required
                />
                <p className="mt-1 text-[11px] text-gray-400">{form.nombre.length}/100</p>
                {errors.nombre && <p className="mt-1 text-xs text-red-600">{errors.nombre}</p>}
              </div>

              <div>
                <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                  Email <span className="text-red-400">*</span>
                </label>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={onChange}
                  maxLength={100}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  required
                />
                <p className="mt-1 text-[11px] text-gray-400">{form.email.length}/100</p>
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
              </div>
            </div>
          </div>

          {/* Sección: Rol y Credenciales */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">🔐 Rol y Credenciales</h3>
            
            <div className="mb-4">
              <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                Rol <span className="text-red-400">*</span>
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

            {/* Password Fields (solo en CREATE) */}
            {!isEditing && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                    Contraseña <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={onChange}
                      maxLength={30}
                      placeholder="Mayús, minús, número"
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
                    Confirmar <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      name="confirm_password"
                      type={showConfirmPasswordCreate ? "text" : "password"}
                      value={form.confirm_password}
                      onChange={onChange}
                      maxLength={30}
                      placeholder="Repetir contraseña"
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
              </div>
            )}
          </div>

          {/* Sección: Vinculación (condicional) */}
          {(form.rol === "inquilino" || form.rol === "propietario") && (
            <div className="border-t pt-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">👤 Vinculación</h3>
              
              {form.rol === "inquilino" && (
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                    Inquilino {!isEditing && <span className="text-red-400">*</span>}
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

              {form.rol === "propietario" && (
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                    Propietario {!isEditing && <span className="text-red-400">*</span>}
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
            </div>
          )}

          {/* Sección: Gestión */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">⚙️ Gestión</h3>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="activo"
                checked={form.activo}
                onChange={onChange}
                className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm font-medium text-gray-700">Activo</span>
            </label>
          </div>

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
