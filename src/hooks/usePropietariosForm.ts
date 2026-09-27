import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { propietariosService } from "../services/propietariosService";
import { getErrorMessage } from "../lib/errors";

interface FormData {
  nombre: string;
  dni: string;
  telefono: string;
  correo: string;
  activo: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

interface Propietario {
  id: string | number;
  nombre: string;
  dni?: string | null;
  telefono?: string | null;
  correo?: string | null;
  activo?: boolean;
  usuario_id?: string | number | null;
}

const EMPTY_FORM: FormData = {
  nombre: "",
  dni: "",
  telefono: "",
  correo: "",
  activo: true,
};

/**
 * Hook para manejar la lógica de formulario de propietarios
 * Validación, CREATE/UPDATE workflows, confirmación
 */
export function usePropietariosForm() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>({ ...EMPTY_FORM });
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [showConfirmCreate, setShowConfirmCreate] = useState(false);
  const [pendingSubmitData, setPendingSubmitData] = useState<FormData | null>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  // =========================================================================
  // MODAL CONTROL
  // =========================================================================

  const openCreate = () => {
    setForm({ ...EMPTY_FORM });
    setErrors({});
    setEditingId(null);
    setModalOpen(true);
  };

  const openEdit = (propietario: Propietario) => {
    setForm({
      nombre: propietario.nombre || "",
      dni: propietario.dni || "",
      telefono: propietario.telefono || "",
      correo: propietario.correo || "",
      activo: propietario.activo !== undefined ? propietario.activo : true,
    });
    setErrors({});
    setEditingId(String(propietario.id));
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setErrors({});
  };

  // =========================================================================
  // FORM HANDLING
  // =========================================================================

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target as any;
    
    // Normalizar valores según el tipo de campo
    const normalizedValue = 
      name === "dni" || name === "telefono" 
        ? value.replace(/\D/g, "")
        : type === "checkbox"
          ? (e.target as HTMLInputElement).checked
          : value;
    
    setForm({ ...form, [name]: normalizedValue });
    
    // Limpiar error del campo cuando el usuario empieza a escribir
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  // =========================================================================
  // VALIDATION
  // =========================================================================

  const validateForm = (): boolean => {
    const nextErrors: FormErrors = {};
    const emailValue = String(form.correo || "").trim();

    // Nombre validation
    if (!form.nombre.trim()) {
      nextErrors.nombre = "El nombre es obligatorio";
    } else if (form.nombre.trim().length > 150) {
      nextErrors.nombre = "Máximo 150 caracteres";
    }

    // DNI validation (optional, 8 digits if provided)
    if (form.dni && !/^[0-9]{8}$/.test(form.dni)) {
      nextErrors.dni = "El DNI debe tener exactamente 8 dígitos";
    }

    // Teléfono validation (optional, 9 digits if provided)
    if (form.telefono && !/^[0-9]{9}$/.test(form.telefono)) {
      nextErrors.telefono = "El teléfono debe tener exactamente 9 dígitos";
    }

    // Correo validation (optional, valid email if provided)
    if (emailValue && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
      nextErrors.correo = "El correo no tiene un formato válido";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  // =========================================================================
  // FORM SUBMISSION
  // =========================================================================

  const handleSubmit = async (e: React.FormEvent): Promise<Propietario | null> => {
    e.preventDefault();
    if (saving) return null;

    if (!validateForm()) {
      toast.error("Revisa los campos marcados");
      return null;
    }

    const payload: FormData = {
      nombre: form.nombre,
      dni: form.dni || "",
      telefono: form.telefono || "",
      correo: form.correo || "",
      activo: form.activo,
    };

    // Si es CREATE, mostrar confirmación
    if (!editingId) {
      setPendingSubmitData(payload);
      setShowConfirmCreate(true);
      return null;
    }

    // Si es UPDATE, enviar directamente
    setSaving(true);
    try {
      await propietariosService.update(editingId, payload);
      toast.success("Propietario actualizado");
      closeModal();
      return { id: editingId, ...payload } as Propietario;
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al guardar"));
      return null;
    } finally {
      setSaving(false);
    }
  };

  const confirmSubmit = async (): Promise<Propietario | null> => {
    if (!pendingSubmitData) return null;

    setSaving(true);
    try {
      const created = await propietariosService.create(pendingSubmitData);
      toast.success("Propietario registrado");
      closeModal();
      setShowConfirmCreate(false);
      setPendingSubmitData(null);
      return created;
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al guardar"));
      return null;
    } finally {
      setSaving(false);
    }
  };

  // =========================================================================
  // EXPORTS
  // =========================================================================

  return {
    // State
    modalOpen,
    editingId,
    form,
    errors,
    saving,
    showConfirmCreate,
    pendingSubmitData,
    firstInputRef,

    // Methods
    openCreate,
    openEdit,
    closeModal,
    handleChange,
    handleSubmit,
    confirmSubmit,
    validateForm,

    // Setters
    setForm,
    setErrors,
    setModalOpen,
    setEditingId,
    setShowConfirmCreate,
    setPendingSubmitData,
    setSaving,
  };
}
