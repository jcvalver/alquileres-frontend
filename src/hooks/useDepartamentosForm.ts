import { useState, useCallback, useRef } from "react";
import toast from "react-hot-toast";
import { departamentosService } from "../services/departamentosService";
import { getErrorMessage } from "../lib/errors";

interface Departamento {
  id: string;
  nombre: string;
  direccion: string;
  descripcion: string;
  precio_mensual: number;
  estado?: string;
  propietario_id?: string;
  estados_departamento?: { nombre?: string | null } | null;
}

const EMPTY_FORM = {
  nombre: "",
  direccion: "",
  descripcion: "",
  precio_mensual: "",
  propietario_id: "",
  estado: "disponible",
};

type FormErrors = Partial<Record<keyof typeof EMPTY_FORM, string>>;

export function useDepartamentosForm(userRole: string) {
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

    if (!form.nombre.trim()) nextErrors.nombre = "El nombre es obligatorio";
    else if (form.nombre.trim().length > 100) nextErrors.nombre = "Máximo 100 caracteres";

    if (!form.direccion.trim()) nextErrors.direccion = "La dirección es obligatoria";
    else if (form.direccion.trim().length > 100) nextErrors.direccion = "Máximo 100 caracteres";

    if (!form.descripcion.trim()) nextErrors.descripcion = "La descripción es obligatoria";
    else if (form.descripcion.trim().length > 200) nextErrors.descripcion = "Máximo 200 caracteres";

    if (!form.precio_mensual || Number(form.precio_mensual) <= 0) nextErrors.precio_mensual = "El precio debe ser mayor a 0";

    if (userRole === "admin" && !form.propietario_id) {
      nextErrors.propietario_id = "Debes seleccionar un propietario";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, [form, userRole]);

  /**
   * Maneja cambios en campos del formulario
   */
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const { name, value, type } = e.target as any;
      let normalizedValue: any =
        name === "precio_mensual" ? (value ? String(value) : "") : type === "checkbox" ? (e.target as HTMLInputElement).checked : value;

      // Validar y formatear precio_mensual (solo dígitos y punto, max 2 decimales)
      if (name === "precio_mensual") {
        let validValue = value;
        if (value !== "") {
          validValue = value.replace(/[^0-9.]/g, "");
          const parts = validValue.split(".");
          if (parts.length > 2) {
            validValue = parts[0] + "." + parts.slice(1).join("");
          }
          if (parts[1]?.length > 2) {
            validValue = parts[0] + "." + parts[1].slice(0, 2);
          }
        }
        normalizedValue = validValue;
      }

      setForm((prev) => ({ ...prev, [name]: normalizedValue }));

      if (errors[name as keyof FormErrors]) {
        setErrors((prev) => ({ ...prev, [name]: undefined }));
      }
    },
    [errors]
  );

  /**
   * Abre modal para crear nuevo departamento
   */
  const openCreate = useCallback(() => {
    setForm({ ...EMPTY_FORM });
    setErrors({});
    setEditingId(null);
    setModalOpen(true);
    setTimeout(() => firstInputRef.current?.focus(), 100);
  }, []);

  /**
   * Abre modal para editar departamento
   */
  const openEdit = useCallback((dep: Departamento) => {
    setForm({
      nombre: dep.nombre,
      direccion: dep.direccion,
      descripcion: dep.descripcion,
      precio_mensual: String(dep.precio_mensual) ?? "",
      propietario_id: dep.propietario_id || "",
      estado: dep.estados_departamento?.nombre || dep.estado || "disponible",
    });
    setErrors({});
    setEditingId(dep.id);
    setModalOpen(true);
    setTimeout(() => firstInputRef.current?.focus(), 100);
  }, []);

  /**
   * Cierra modal y limpia estado
   */
  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setErrors({});
  }, []);

  /**
   * Maneja submit del formulario (CREATE -> confirmación, UPDATE -> directo)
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
        direccion: form.direccion,
        descripcion: form.descripcion,
        precio_mensual: Number(form.precio_mensual),
        estado: form.estado || "disponible",
      };

      if (userRole === "admin" && !editingId) {
        payload.propietario_id = form.propietario_id;
      }

      // Si es CREATE, mostrar confirmación
      if (!editingId) {
        setPendingSubmitData(payload);
        setShowConfirmCreate(true);
        return;
      }

      // Si es UPDATE, enviar directamente
      setSaving(true);
      try {
        const updated = await departamentosService.update(editingId, payload);
        toast.success("Departamento actualizado");
        closeModal();
        return updated;
      } catch (e: any) {
        toast.error(getErrorMessage(e, "Error al guardar"));
      } finally {
        setSaving(false);
      }
    },
    [form, editingId, saving, validateForm, userRole, closeModal]
  );

  /**
   * Confirma la creación del departamento después de validación
   */
  const confirmSubmit = useCallback(async () => {
    if (!pendingSubmitData) return;
    setSaving(true);
    try {
      const nuevoDepto = await departamentosService.create(pendingSubmitData);
      toast.success("Departamento creado");
      closeModal();
      setShowConfirmCreate(false);
      setPendingSubmitData(null);
      return nuevoDepto;
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al guardar"));
    } finally {
      setSaving(false);
    }
  }, [pendingSubmitData, closeModal]);

  return {
    // States
    modalOpen,
    editingId,
    form,
    errors,
    saving,
    showConfirmCreate,
    pendingSubmitData,
    firstInputRef,

    // Methods
    handleChange,
    openCreate,
    openEdit,
    closeModal,
    handleSubmit,
    confirmSubmit,

    // Setters
    setShowConfirmCreate,
  };
}
