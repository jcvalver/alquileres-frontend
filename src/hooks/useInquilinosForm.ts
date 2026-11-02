import { useState, useCallback, useRef } from "react";
import toast from "react-hot-toast";
import { inquilinosService } from "../services/inquilinosService";
import { getErrorMessage } from "../lib/errors";

interface Inquilino {
  id: string | number;
  nombre: string;
  apellido?: string | null;
  dni: string;
  telefono?: string | null;
  correo?: string | null;
  direccion?: string | null;
  usuario_id?: string | number | null;
  propietario_id?: string | number | null;
  activo?: boolean;
}

const EMPTY_FORM = {
  nombre: "",
  apellido: "",
  dni: "",
  telefono: "",
  correo: "",
  direccion: "",
  propietario_id: "",
  activo: true,
};

type FormErrors = Partial<Record<keyof typeof EMPTY_FORM, string>>;

export function useInquilinosForm(userRole: string) {
  // UI States
  const [modalOpen, setModalOpen] = useState(false);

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
   * Valida el formulario
   */
  const validateForm = useCallback(() => {
    const nextErrors: FormErrors = {};
    const emailValue = String(form.correo || "").trim();
    const telefonoValue = String(form.telefono || "").trim();
    const direccionValue = String(form.direccion || "").trim();

    if (!form.nombre.trim()) nextErrors.nombre = "El nombre es obligatorio";
    else if (form.nombre.trim().length > 50) nextErrors.nombre = "Máximo 50 caracteres";

    if (!/^[0-9]{8}$/.test(form.dni)) nextErrors.dni = "El DNI debe tener exactamente 8 dígitos";

    if (!telefonoValue) nextErrors.telefono = "El teléfono es obligatorio";
    else if (!/^[0-9]{9}$/.test(telefonoValue)) nextErrors.telefono = "El teléfono debe tener exactamente 9 dígitos";

    if (!emailValue) nextErrors.correo = "El correo es obligatorio";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) nextErrors.correo = "El correo no tiene un formato válido";

    if (!direccionValue) nextErrors.direccion = "La dirección es obligatoria";
    else if (direccionValue.length > 100) nextErrors.direccion = "Máximo 100 caracteres";

    if (userRole === "admin" && !form.propietario_id) {
      nextErrors.propietario_id = "Debes seleccionar un propietario";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, [form, userRole]);

  /**
   * Maneja cambios en los campos del formulario
   */
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { name, value, type } = e.target as any;
      const normalizedValue =
        name === "dni" || name === "telefono"
          ? value.replace(/\D/g, "")
          : type === "checkbox"
            ? (e.target as HTMLInputElement).checked
            : value;

      setForm((prev) => {
        const updated = { ...prev, [name]: normalizedValue };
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
   * Abre el modal para crear inquilino
   */
  const openCreate = useCallback(() => {
    setForm({ ...EMPTY_FORM });
    setErrors({});
    setEditingId(null);
    setModalOpen(true);
  }, []);

  /**
   * Abre el modal para editar inquilino
   */
  const openEdit = useCallback((inquilino: Inquilino) => {
    setForm({
      nombre: inquilino.nombre || "",
      apellido: "",
      dni: inquilino.dni || "",
      telefono: inquilino.telefono || "",
      correo: inquilino.correo || "",
      direccion: inquilino.direccion || "",
      propietario_id: String(inquilino.propietario_id || ""),
      activo: inquilino.activo !== undefined ? inquilino.activo : true,
    });
    setErrors({});
    setEditingId(String(inquilino.id));
    setModalOpen(true);
  }, []);

  /**
   * Limpia los datos del modal
   */
  const cleanupModal = useCallback(() => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setErrors({});
  }, []);

  /**
   * Cierra el modal con limpieza diferida
   */
  const closeModal = useCallback(() => {
    setModalOpen(false);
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
        apellido: null,
        dni: form.dni,
        telefono: form.telefono,
        correo: form.correo,
        direccion: form.direccion,
        activo: form.activo,
      };

      if (userRole === "admin") {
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
        const updatedInquilino = await inquilinosService.update(editingId as any, payload);
        toast.success("Inquilino actualizado");
        closeModal();
        return updatedInquilino;
      } catch (e: any) {
        toast.error(getErrorMessage(e, "Error al guardar"));
      } finally {
        setSaving(false);
      }
    },
    [saving, form, editingId, userRole, validateForm, closeModal]
  );

  /**
   * Confirma y crea el inquilino
   */
  const confirmSubmit = useCallback(
    async (onSuccess?: () => Promise<void>) => {
      if (!pendingSubmitData) return;
      setSaving(true);
      try {
        const nuevoInquilino = await inquilinosService.create(pendingSubmitData);
        setShowConfirmCreate(false);
        setPendingSubmitData(null);
        toast.success("Inquilino registrado");
        closeModal();

        // Ejecutar callback si existe
        if (onSuccess) {
          await onSuccess();
        }

        return nuevoInquilino;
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
