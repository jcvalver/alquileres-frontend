import { useEffect } from "react";
import { Eye, EyeOff } from "lucide-react";

interface ChangePasswordModalProps {
  isOpen: boolean;
  form: {
    current_password: string;
    new_password: string;
    confirm_password: string;
  };
  errors: {
    current_password?: string;
    new_password?: string;
    confirm_password?: string;
  };
  changing: boolean;
  showCurrentPassword: boolean;
  showNewPassword: boolean;
  showConfirmPassword: boolean;
  onClose: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  onToggleCurrentPassword: () => void;
  onToggleNewPassword: () => void;
  onToggleConfirmPassword: () => void;
}

export function ChangePasswordModal({
  isOpen,
  form,
  errors,
  changing,
  showCurrentPassword,
  showNewPassword,
  showConfirmPassword,
  onClose,
  onChange,
  onSubmit,
  onToggleCurrentPassword,
  onToggleNewPassword,
  onToggleConfirmPassword,
}: ChangePasswordModalProps) {
  // Sincronizar focus con animación de apertura
  useEffect(() => {
    if (isOpen) {
      let timeoutId: ReturnType<typeof setTimeout>;
      const rafId = requestAnimationFrame(() => {
        timeoutId = setTimeout(() => {
          const firstInput = document.querySelector(
            '[name="current_password"]'
          ) as HTMLInputElement;
          firstInput?.focus();
        }, 180);
      });
      return () => {
        cancelAnimationFrame(rafId);
        if (timeoutId) clearTimeout(timeoutId);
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
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-lg p-6 z-10">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Cambiar Contraseña</h2>

        <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4">
          {/* Contraseña Actual */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              Contraseña Actual
            </label>
            <div className="relative">
              <input
                name="current_password"
                type={showCurrentPassword ? "text" : "password"}
                value={form.current_password}
                onChange={onChange}
                maxLength={30}
                className="w-full border rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                required
              />
              <button
                type="button"
                onClick={onToggleCurrentPassword}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
              >
                {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.current_password && (
              <p className="mt-1 text-xs text-red-600">{errors.current_password}</p>
            )}
          </div>

          {/* Nueva Contraseña */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              Nueva Contraseña
            </label>
            <div className="relative">
              <input
                name="new_password"
                type={showNewPassword ? "text" : "password"}
                value={form.new_password}
                onChange={onChange}
                maxLength={30}
                className="w-full border rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                required
              />
              <button
                type="button"
                onClick={onToggleNewPassword}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
              >
                {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.new_password && (
              <p className="mt-1 text-xs text-red-600">{errors.new_password}</p>
            )}
          </div>

          {/* Confirmar Nueva Contraseña */}
          <div>
            <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
              Confirmar Nueva Contraseña
            </label>
            <div className="relative">
              <input
                name="confirm_password"
                type={showConfirmPassword ? "text" : "password"}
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
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.confirm_password && (
              <p className="mt-1 text-xs text-red-600">{errors.confirm_password}</p>
            )}
          </div>

          {/* Botones */}
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={changing}
              className="px-4 py-2 text-sm rounded-lg border text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={changing}
              className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {changing ? "Cambiando..." : "Cambiar Contraseña"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
