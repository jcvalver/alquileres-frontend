import { useState, useCallback } from "react";
import toast from "react-hot-toast";
import { usuariosService } from "../services/usuariosService";
import { getErrorMessage } from "../lib/errors";

const EMPTY_PASSWORD_FORM = {
  current_password: "",
  new_password: "",
  confirm_password: "",
};

type PasswordErrors = {
  current_password?: string;
  new_password?: string;
  confirm_password?: string;
};

export function useChangePassword() {
  // UI States
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form States
  const [changePasswordId, setChangePasswordId] = useState<string | null>(null);
  const [changePasswordForm, setChangePasswordForm] = useState({ ...EMPTY_PASSWORD_FORM });
  const [changePasswordErrors, setChangePasswordErrors] = useState<PasswordErrors>({});
  const [changingPassword, setChangingPassword] = useState(false);

  /**
   * Valida el formulario de cambio de contraseña
   */
  const validateChangePassword = useCallback(() => {
    const nextErrors: PasswordErrors = {};

    if (!changePasswordForm.current_password) {
      nextErrors.current_password = "La contraseña actual es requerida";
    } else if (changePasswordForm.current_password.length > 30) {
      nextErrors.current_password = "Máximo 30 caracteres";
    }

    if (!changePasswordForm.new_password) {
      nextErrors.new_password = "La nueva contraseña es requerida";
    } else if (changePasswordForm.new_password.length < 6) {
      nextErrors.new_password = "Mínimo 6 caracteres";
    } else if (changePasswordForm.new_password.length > 30) {
      nextErrors.new_password = "Máximo 30 caracteres";
    } else if (
      changePasswordForm.new_password.trim() === changePasswordForm.current_password.trim()
    ) {
      nextErrors.new_password = "La nueva contraseña debe ser diferente de la actual";
    }

    if (!changePasswordForm.confirm_password) {
      nextErrors.confirm_password = "Debe confirmar la nueva contraseña";
    } else if (changePasswordForm.confirm_password.length > 30) {
      nextErrors.confirm_password = "Máximo 30 caracteres";
    } else if (changePasswordForm.confirm_password !== changePasswordForm.new_password) {
      nextErrors.confirm_password = "Las contraseñas no coinciden";
    }

    setChangePasswordErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, [changePasswordForm]);

  /**
   * Maneja cambios en los campos de contraseña
   */
  const handleChangePasswordChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      setChangePasswordForm({ ...changePasswordForm, [name]: value });
      if (changePasswordErrors[name as keyof PasswordErrors]) {
        setChangePasswordErrors((prev) => ({ ...prev, [name]: undefined }));
      }
    },
    [changePasswordForm, changePasswordErrors]
  );

  /**
   * Limpia los datos del modal después de que termine la animación
   */
  const cleanupChangePassword = useCallback(() => {
    setChangePasswordId(null);
    setChangePasswordForm({ ...EMPTY_PASSWORD_FORM });
    setChangePasswordErrors({});
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  }, []);

  /**
   * Cierra el modal con limpieza diferida
   */
  const closeChangePassword = useCallback(() => {
    setChangePasswordOpen(false);
    // Limpiar datos DESPUÉS de que termine la animación (180ms)
    setTimeout(cleanupChangePassword, 200);
  }, [cleanupChangePassword]);

  /**
   * Abre el modal para cambiar contraseña
   */
  const openChangePassword = useCallback((userId: string) => {
    setChangePasswordId(userId);
    setChangePasswordForm({ ...EMPTY_PASSWORD_FORM });
    setChangePasswordErrors({});
    setChangePasswordOpen(true);
  }, []);

  /**
   * Maneja el submit del formulario de cambio de contraseña
   */
  const handleChangePassword = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (changingPassword || !changePasswordId) return;
      if (!validateChangePassword()) {
        toast.error("Revisa los campos marcados");
        return;
      }

      // Confirmación del usuario
      const confirmed = window.confirm(
        "¿Estás seguro de que deseas cambiar la contraseña?\n\nEsta acción no se puede deshacer."
      );
      if (!confirmed) return;

      setChangingPassword(true);
      try {
        await usuariosService.update(changePasswordId as any, {
          password: changePasswordForm.new_password,
        });
        toast.success("Contraseña actualizada exitosamente");
        closeChangePassword();
      } catch (e: any) {
        toast.error(getErrorMessage(e, "Error al cambiar contraseña"));
      } finally {
        setChangingPassword(false);
      }
    },
    [changingPassword, changePasswordId, changePasswordForm, validateChangePassword, closeChangePassword]
  );

  return {
    // States
    changePasswordOpen,
    setChangePasswordOpen,
    changePasswordId,
    changePasswordForm,
    changePasswordErrors,
    changingPassword,
    showCurrentPassword,
    setShowCurrentPassword,
    showNewPassword,
    setShowNewPassword,
    showConfirmPassword,
    setShowConfirmPassword,

    // Handlers
    handleChangePasswordChange,
    handleChangePassword,
    validateChangePassword,
    openChangePassword,
    closeChangePassword,
  };
}
