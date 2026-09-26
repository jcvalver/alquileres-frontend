import { useState, useCallback, useRef } from "react";
import toast from "react-hot-toast";
import { usuariosService } from "../services/usuariosService";
import { getErrorMessage } from "../lib/errors";
import { UsuarioCreateSchema, UsuarioUpdateSchema } from "../lib/validation-schemas";

interface Usuario {
  id: string | number;
  nombre: string;
  email: string;
  rol: string;
  activo?: boolean;
  creado_en?: string;
  inquilino_id?: string | number | null;
  propietario_id?: string | number | null;
}

const EMPTY_FORM = {
  nombre: "",
  email: "",
  password: "",
  confirm_password: "",
  rol: "propietario",
  inquilino_id: "",
  propietario_id: "",
  activo: true,
};

type FormErrors = Partial<Record<keyof typeof EMPTY_FORM, string>>;

export function useUsuariosForm(
  usuarios: Usuario[]
) {
  // UI States
  const [modalOpen, setModalOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPasswordCreate, setShowConfirmPasswordCreate] = useState(false);

  // Form States
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  // Confirmation Dialog States
  const [showConfirmCreate, setShowConfirmCreate] = useState(false);
  const [pendingSubmitData, setPendingSubmitData] = useState<any>(null);

  // References
  const firstInputRef = useRef<HTMLInputElement | null>(null);

  /**
   * Valida el formulario usando Zod schemas
   */
  const validateForm = useCallback(() => {
    const nextErrors: FormErrors = {};

    const dataForZod: any = {
      nombre: form.nombre,
      email: form.email,
      rol: form.rol,
      activo: form.activo,
      inquilino_id: form.inquilino_id || undefined,
      propietario_id: form.propietario_id || undefined,
    };

    // En UPDATE no incluir password vacío en validación
    if (!editingId) {
      dataForZod.password = form.password;
      dataForZod.confirm_password = form.confirm_password;
    } else {
      // En UPDATE, solo incluir password si se intenta cambiar
      if (form.password) {
        dataForZod.password = form.password;
        dataForZod.confirm_password = form.confirm_password;
      }
    }

    const schema = editingId ? UsuarioUpdateSchema : UsuarioCreateSchema;
    const zres = schema.safeParse(dataForZod as any);
    if (!zres.success) {
      const fe = zres.error.formErrors.fieldErrors as Record<string, string[] | undefined>;
      for (const k in fe) {
        const v = fe[k];
        if (v && v.length) nextErrors[k as keyof FormErrors] = v.join(", ");
      }
    }

    // Validaciones adicionales (uniqueness)
    if (!nextErrors.nombre) {
      const nombreTrim = form.nombre.trim();
      if (nombreTrim.length === 0) nextErrors.nombre = "El nombre es obligatorio";
      else if (
        !editingId &&
        usuarios.some((u) => u.nombre.toLowerCase() === nombreTrim.toLowerCase())
      ) {
        nextErrors.nombre = "Este nombre de usuario ya está registrado";
      }
    }

    if (!nextErrors.email) {
      const emailTrim = form.email.trim();
      if (emailTrim.length === 0) nextErrors.email = "El email es obligatorio";
      else if (
        !editingId &&
        usuarios.some((u) => u.email.toLowerCase() === emailTrim.toLowerCase())
      ) {
        nextErrors.email = "Este email ya está registrado";
      } else if (
        editingId &&
        usuarios.some(
          (u) =>
            String(u.id) !== editingId && u.email.toLowerCase() === emailTrim.toLowerCase()
        )
      ) {
        nextErrors.email = "Este email ya está registrado";
      }
    }

    // Validaciones de rol-específicas
    if (form.rol === "inquilino" && !form.inquilino_id) {
      if (!editingId) nextErrors.inquilino_id = "Debes seleccionar un inquilino";
      else {
        const usuarioActual = usuarios.find((u) => String(u.id) === editingId);
        if (usuarioActual?.rol?.toLowerCase() !== "inquilino") {
          nextErrors.inquilino_id = "Debes seleccionar un inquilino para este rol";
        }
      }
    }

    if (form.rol === "propietario" && !form.propietario_id) {
      if (!editingId) nextErrors.propietario_id = "Debes seleccionar un propietario";
      else {
        const usuarioActual = usuarios.find((u) => String(u.id) === editingId);
        if (usuarioActual?.rol?.toLowerCase() !== "propietario") {
          nextErrors.propietario_id = "Debes seleccionar un propietario para este rol";
        }
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, [form, editingId, usuarios]);

  /**
   * Maneja cambios en los campos del formulario
   */
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { name, value, type } = e.target as any;
      const fieldValue =
        type === "checkbox" ? (e.target as HTMLInputElement).checked : value;

      setForm((prev) => {
        const updated = { ...prev, [name]: fieldValue };
        // Limpiar errores del campo si existen
        if (errors[name as keyof FormErrors]) {
          setErrors((prevErrors) => {
            const newErrors = { ...prevErrors };
            delete newErrors[name as keyof FormErrors];
            return newErrors;
          });
        }
        return updated;
      });
    },
    [errors]
  );

  /**
   * Abre el modal para crear usuario
   */
  const openCreate = useCallback(() => {
    setForm({ ...EMPTY_FORM });
    setErrors({});
    setEditingId(null);
    setModalOpen(true);
  }, []);

  /**
   * Abre el modal para editar usuario
   */
  const openEdit = useCallback((usuario: Usuario) => {
    setForm({
      nombre: usuario.nombre || "",
      email: usuario.email || "",
      password: "",
      confirm_password: "",
      rol: usuario.rol?.toLowerCase() || "propietario",
      inquilino_id: usuario.inquilino_id ? String(usuario.inquilino_id) : "",
      propietario_id: usuario.propietario_id ? String(usuario.propietario_id) : "",
      activo: usuario.activo !== undefined ? usuario.activo : true,
    });
    setErrors({});
    setEditingId(String(usuario.id));
    setModalOpen(true);
  }, []);

  /**
   * Limpia los datos del modal después de que termine la animación
   */
  const cleanupModal = useCallback(() => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setErrors({});
    setShowPassword(false);
    setShowConfirmPasswordCreate(false);
  }, []);

  /**
   * Cierra el modal con limpieza diferida
   */
  const closeModal = useCallback(() => {
    setModalOpen(false);
    // Limpiar datos DESPUÉS de que termine la animación (180ms)
    setTimeout(cleanupModal, 200);
  }, [cleanupModal]);

  /**
   * Maneja el submit del formulario
   */
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (saving) return;
      if (!validateForm()) {
        toast.error("Revisa los campos marcados");
        return;
      }

      const payload: any = {
        nombre: form.nombre,
        email: form.email,
        rol: form.rol,
        activo: form.activo,
      };

      // Solo agregar password en CREATE
      if (!editingId && form.password) {
        payload.password = form.password;
        payload.confirm_password = form.confirm_password;
      }

      if (form.rol === "inquilino" && !editingId) {
        payload.inquilino_id = form.inquilino_id;
      }

      if (form.rol === "propietario" && !editingId) {
        payload.propietario_id = form.propietario_id;
      }

      // Si es CREATE, mostrar confirmación
      if (!editingId) {
        setPendingSubmitData(payload);
        setShowConfirmCreate(true);
        return;
      }

      // Si es UPDATE, actualizar directamente
      setSaving(true);
      try {
        const updatedUsuario = await usuariosService.update(editingId as any, payload);
        toast.success("Usuario actualizado");
        closeModal();
        // Retornar usuario actualizado para que componente padre lo procese
        return updatedUsuario;
      } catch (e: any) {
        toast.error(getErrorMessage(e, "Error al guardar"));
      } finally {
        setSaving(false);
      }
    },
    [saving, form, editingId, validateForm, closeModal]
  );

  /**
   * Confirma y crea el usuario
   */
  const confirmSubmit = useCallback(
    async (onSuccess?: () => Promise<void>) => {
      if (!pendingSubmitData) return;
      setSaving(true);
      try {
        const nuevoUsuario = await usuariosService.create(pendingSubmitData);
        setShowConfirmCreate(false);
        setPendingSubmitData(null);
        toast.success("Usuario registrado");
        closeModal();
        
        // Ejecutar callback si existe (para recargar datos de referencia)
        if (onSuccess) {
          await onSuccess();
        }
        
        return nuevoUsuario;
      } catch (e: any) {
        toast.error(getErrorMessage(e, "Error al guardar"));
      } finally {
        setSaving(false);
      }
    },
    [pendingSubmitData, closeModal]
  );

  return {
    // States
    modalOpen,
    setModalOpen,
    editingId,
    form,
    errors,
    saving,
    showPassword,
    setShowPassword,
    showConfirmPasswordCreate,
    setShowConfirmPasswordCreate,
    showConfirmCreate,
    setShowConfirmCreate,
    pendingSubmitData,
    setPendingSubmitData,
    firstInputRef,
    
    // Handlers
    handleChange,
    handleSubmit,
    validateForm,
    openCreate,
    openEdit,
    closeModal,
    confirmSubmit,
  };
}
