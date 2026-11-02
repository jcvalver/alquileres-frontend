import { useState, useCallback, useRef } from "react";
import toast from "react-hot-toast";
import { contratosService } from "../services/contratosService";
import { getErrorMessage } from "../lib/errors";

interface Contrato {
  id: string | number;
  departamento_id: string | number;
  inquilino_id: string | number;
  fecha_inicio: string;
  fecha_fin?: string | null;
  monto_mensual: number | string;
  dia_vencimiento: number;
  estados_contrato?: { nombre?: string | null } | null;
}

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

const EMPTY_FORM = {
  departamento_id: "",
  inquilino_id: "",
  fecha_inicio: "",
  fecha_fin: "",
  monto_mensual: "",
  dia_vencimiento: "5",
  estado: "activo",
};

type FormData = typeof EMPTY_FORM;
type FormErrors = Partial<Record<keyof FormData, string>>;

/**
 * Convierte fecha raw a formato input (YYYY-MM-DD)
 */
function toInputDate(raw?: string | null): string {
  if (!raw) return "";
  const s = String(raw);
  return s.split("T")[0];
}

/**
 * Hook para manejar lógica de formulario de contratos
 * Validación, CREATE/UPDATE workflows, confirmación
 */
export function useContratosForm(departamentos: DepartamentoOption[], inquilinos: InquilinoOption[]) {
  // =========================================================================
  // STATE
  // =========================================================================
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>({ ...EMPTY_FORM });
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [showConfirmCreate, setShowConfirmCreate] = useState(false);
  const [pendingSubmitData, setPendingSubmitData] = useState<any>(null);
  const firstInputRef = useRef<HTMLSelectElement>(null);

  // =========================================================================
  // MODAL CONTROL
  // =========================================================================

  const openCreate = useCallback(() => {
    setForm({ ...EMPTY_FORM });
    setErrors({});
    setEditingId(null);
    setModalOpen(true);
  }, []);

  const openEdit = useCallback((contrato: Contrato) => {
    setForm({
      departamento_id: String(contrato.departamento_id),
      inquilino_id: String(contrato.inquilino_id),
      fecha_inicio: toInputDate(contrato.fecha_inicio),
      fecha_fin: toInputDate(contrato.fecha_fin),
      monto_mensual: String(contrato.monto_mensual ?? ""),
      dia_vencimiento: String(contrato.dia_vencimiento ?? 5),
      estado: contrato.estados_contrato?.nombre || "activo",
    });
    setErrors({});
    setEditingId(String(contrato.id));
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setErrors({});
  }, []);

  // =========================================================================
  // FORM HANDLING
  // =========================================================================

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { name, value } = e.target;
      
      setForm((prev) => {
        const updated = { ...prev, [name]: value };
        
        // Auto-fill monto_mensual cuando se selecciona departamento
        if (name === "departamento_id" && value) {
          const selectedDept = departamentos.find((d) => String(d.id) === value);
          if (selectedDept) {
            updated.monto_mensual = String(selectedDept.precio_mensual);
          }
        }
        
        // Validar y formatear monto_mensual (solo dígitos y punto, max 2 decimales)
        if (name === "monto_mensual") {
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
          updated.monto_mensual = validValue;
        }
        
        // Validar y formatear dia_vencimiento (solo dígitos, max 31)
        if (name === "dia_vencimiento") {
          let validValue = value;
          if (value !== "") {
            // Solo dígitos
            validValue = value.replace(/[^0-9]/g, "");
            // Limitar a 31 máximo
            const num = Number(validValue);
            if (num > 31) {
              validValue = "31";
            }
          }
          updated.dia_vencimiento = validValue;
        }
        
        return updated;
      });
      
      // Limpiar error del campo cuando el usuario empieza a escribir
      if (errors[name as keyof FormErrors]) {
        setErrors((prev) => ({ ...prev, [name]: undefined }));
      }
    },
    [departamentos, errors]
  );

  // =========================================================================
  // VALIDATION
  // =========================================================================

  const validateForm = useCallback((): boolean => {
    const nextErrors: FormErrors = {};

    // Validar departamento (requerido en CREATE)
    if (!editingId && !form.departamento_id) {
      nextErrors.departamento_id = "Selecciona un departamento";
    }

    // Validar inquilino (requerido en CREATE)
    if (!editingId && !form.inquilino_id) {
      nextErrors.inquilino_id = "Selecciona un inquilino";
    }

    // Validar fecha inicio
    if (!form.fecha_inicio) {
      nextErrors.fecha_inicio = "La fecha de inicio es obligatoria";
    }

    // Validar fecha fin (si existe, debe ser >= fecha_inicio)
    if (form.fecha_fin && form.fecha_inicio && form.fecha_fin < form.fecha_inicio) {
      nextErrors.fecha_fin = "La fecha fin no puede ser menor a la fecha de inicio";
    }

    // Validar monto mensual
    if (!form.monto_mensual || Number(form.monto_mensual) <= 0) {
      nextErrors.monto_mensual = "El monto mensual debe ser mayor que 0";
    }

    // Validar día de vencimiento (1-31)
    const dia = Number(form.dia_vencimiento);
    if (!form.dia_vencimiento || Number.isNaN(dia) || dia < 1 || dia > 31) {
      nextErrors.dia_vencimiento = "El día de vencimiento debe estar entre 1 y 31";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, [form, editingId]);

  // =========================================================================
  // FORM SUBMISSION
  // =========================================================================

  const handleSubmit = useCallback(
    async (e: React.FormEvent): Promise<Contrato | null> => {
      e.preventDefault();
      if (saving) return null;

      if (!validateForm()) {
        toast.error("Revisa los campos marcados");
        return null;
      }

      // Si es CREATE, mostrar confirmación
      if (!editingId) {
        const selectedDept = departamentos.find((d) => String(d.id) === form.departamento_id);
        const selectedInq = inquilinos.find((i) => String(i.id) === form.inquilino_id);
        
        setPendingSubmitData({
          departamento_id: Number(form.departamento_id),
          inquilino_id: Number(form.inquilino_id),
          fecha_inicio: form.fecha_inicio,
          fecha_fin: form.fecha_fin || null,
          monto_mensual: Number(form.monto_mensual),
          dia_vencimiento: Number(form.dia_vencimiento),
          estado: form.estado,
          departamento_name: selectedDept?.nombre,
          inquilino_name: selectedInq ? `${selectedInq.nombre}${selectedInq.apellido ? ` ${selectedInq.apellido}` : ""}` : null,
        });
        setShowConfirmCreate(true);
        return null;
      }

      // Si es UPDATE, enviar directamente
      setSaving(true);
      try {
        const payload = {
          fecha_inicio: form.fecha_inicio,
          fecha_fin: form.fecha_fin || null,
          monto_mensual: Number(form.monto_mensual),
          dia_vencimiento: Number(form.dia_vencimiento),
          estado: form.estado,
        };
        await contratosService.update(BigInt(editingId), payload);
        toast.success("Contrato actualizado");
        closeModal();
        return { id: editingId, ...payload, departamento_id: form.departamento_id, inquilino_id: form.inquilino_id } as Contrato;
      } catch (e: any) {
        toast.error(getErrorMessage(e, "Error al guardar"));
        return null;
      } finally {
        setSaving(false);
      }
    },
    [saving, form, editingId, departamentos, inquilinos, validateForm, closeModal]
  );

  /**
   * Confirma y crea el contrato
   */
  const confirmSubmit = useCallback(
    async (): Promise<Contrato | null> => {
      if (!pendingSubmitData) return null;
      setSaving(true);
      try {
        const created = await contratosService.create(pendingSubmitData);
        toast.success("Contrato creado");
        setShowConfirmCreate(false);
        setPendingSubmitData(null);
        closeModal();
        return created;
      } catch (e: any) {
        toast.error(getErrorMessage(e, "Error al guardar"));
        return null;
      } finally {
        setSaving(false);
      }
    },
    [pendingSubmitData, closeModal]
  );

  // =========================================================================
  // EXPORTS
  // =========================================================================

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

    // Methods
    openCreate,
    openEdit,
    closeModal,
    handleChange,
    handleSubmit,
    confirmSubmit,
    validateForm,
  };
}
