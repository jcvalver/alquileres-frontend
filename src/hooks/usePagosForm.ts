import { useState, useCallback, useRef } from "react";
import toast from "react-hot-toast";
import { apiFetch } from "../lib/api";
import { getErrorMessage } from "../lib/errors";
import { formatDateObjectToISO } from "../lib/pagos-utils";
import { BR } from "../config/business-rules";

/**
 * Sanitiza el campo Notas para prevenir inyecciones de comandos
 * Remueve caracteres peligrosos y controla la longitud
 */
function sanitizeNotas(text: string): string {
  if (!text) return "";
  
  // Limitar a máximo de caracteres permitidos
  const maxLen = BR.pago.notas.max;
  let sanitized = text.slice(0, maxLen);
  
  // Remover caracteres de control (< > ; | & $ ` \ newline con comandos)
  // Pero permitir saltos de línea normales
  sanitized = sanitized.replace(/[<>|&$`\\]/g, "");
  
  // Remover secuencias que parecen comandos shell peligrosos
  sanitized = sanitized.replace(/\$\{.*?\}/g, ""); // ${...} - template literals
  sanitized = sanitized.replace(/\$\(.*?\)/g, ""); // $(...) - command substitution
  sanitized = sanitized.replace(/`.*?`/g, ""); // backticks - command execution
  
  // Remover múltiples espacios consecutivos
  sanitized = sanitized.replace(/  +/g, " ");
  
  return sanitized;
}

// ============================================================================
// INTERFACES
// ============================================================================

interface Pago {
  id: number;
  periodo: string;
  fecha_pago?: string;
  monto_esperado: number;
  monto_pagado?: number;
  metodo: string;
  estado_id?: number;
  estado?: { id: number; nombre: string };
  notas?: string;
  tipo_pago_id?: number;
  tipo_pago?: { id: number; nombre: string };
  comprobante_pago?: string;
  comprobante_url?: string;
  recibo_pago?: string;
  recibo_url?: string;
}

interface FormData {
  periodo: string;
  fecha_pago: string;
  monto_esperado: number | string;
  monto_pagado: number | string;
  metodo: string;
  estado_id: number | string;
  notas: string;
  tipo_pago_id: number | string | null;
  comprobante_file?: File;
  comprobante_preview?: string;
  comprobante_url?: string;
  recibo_file?: File;
  recibo_preview?: string;
  recibo_url?: string;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const EMPTY_FORM: FormData = {
  periodo: "",
  fecha_pago: "",
  monto_esperado: "",
  monto_pagado: "",
  metodo: "efectivo",
  estado_id: 1,
  notas: "",
  tipo_pago_id: null,
};

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

/**
 * Valida que sea imagen
 */
function isValidImageFile(file: File): boolean {
  return file.type.startsWith("image/");
}

/**
 * Valida tamaño de archivo
 */
function isValidFileSize(file: File): boolean {
  return file.size <= MAX_FILE_SIZE;
}

/**
 * Hook para manejar lógica de formulario de pagos
 * Validación, CREATE/EDIT workflows, file handling
 */
export function usePagosForm() {
  // =========================================================================
  // STATE
  // =========================================================================
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormData>({ ...EMPTY_FORM });
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [showConfirmCreate, setShowConfirmCreate] = useState(false);
  const [pendingSubmitData, setPendingSubmitData] = useState<any>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);

  // =========================================================================
  // MODAL CONTROL
  // =========================================================================

  const openCreate = useCallback(() => {
    setForm({ ...EMPTY_FORM });
    setErrors({});
    setEditingId(null);
    setModalOpen(true);
  }, []);

  const openEdit = useCallback((pago: Pago) => {
    setForm({
      periodo: pago.periodo ? String(pago.periodo).slice(0, 10) : "",
      fecha_pago: pago.fecha_pago ? String(pago.fecha_pago).slice(0, 10) : "",
      monto_esperado: pago.monto_esperado ?? "",
      monto_pagado: pago.monto_pagado ?? "",
      metodo: pago.metodo || "efectivo",
      estado_id: pago.estado_id ?? pago.estado?.id ?? 1,
      notas: pago.notas || "",
      tipo_pago_id: pago.tipo_pago_id ?? pago.tipo_pago?.id ?? null,
      comprobante_url: pago.comprobante_url,
      recibo_url: pago.recibo_url,
    });
    setErrors({});
    setEditingId(pago.id);
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    // Limpiar preview URLs
    if (form.comprobante_preview) {
      try {
        URL.revokeObjectURL(form.comprobante_preview);
      } catch {}
    }
    if (form.recibo_preview) {
      try {
        URL.revokeObjectURL(form.recibo_preview);
      } catch {}
    }
    setModalOpen(false);
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setErrors({});
  }, [form.comprobante_preview, form.recibo_preview]);

  // =========================================================================
  // FORM HANDLING
  // =========================================================================

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const { name, value } = e.target;
      
      // Si es cambio de monto_pagado, validar y sincronizar
      if (name === "monto_pagado") {
        // Validar: solo números y máximo 2 decimales
        let validValue = value;
        if (value !== "") {
          // Rechazar caracteres no válidos
          validValue = value.replace(/[^0-9.]/g, "");
          
          // Solo permitir un punto
          const parts = validValue.split(".");
          if (parts.length > 2) {
            validValue = parts[0] + "." + parts.slice(1).join("");
          }
          
          // Máximo 2 decimales
          if (parts[1]?.length > 2) {
            validValue = parts[0] + "." + parts[1].slice(0, 2);
          }
        }
        
        setForm((prev) => ({
          ...prev,
          monto_pagado: validValue,
          monto_esperado: validValue, // Mantener sincronizado
        }));
      } else if (name === "notas") {
        // Sanitizar notas
        const sanitized = sanitizeNotas(value);
        setForm((prev) => ({
          ...prev,
          [name]: sanitized,
        }));
      } else {
        setForm((prev) => ({
          ...prev,
          [name]: value,
        }));
      }

      // Limpiar error cuando usuario empieza a escribir
      if (errors[name as keyof FormErrors]) {
        setErrors((prev) => ({ ...prev, [name]: undefined }));
      }
    },
    [errors]
  );

  /**
   * Maneja selección de mes/año en DatePicker de período
   */
  const handlePeriodoChange = useCallback((date: Date | null) => {
    if (!date) return;
    
    const isoString = formatDateObjectToISO(date);
    if (isoString) {
      setForm((prev) => ({
        ...prev,
        periodo: isoString,
      }));

      // Limpiar error cuando usuario selecciona fecha
      if (errors.periodo) {
        setErrors((prev) => ({ ...prev, periodo: undefined }));
      }
    }
  }, [errors.periodo]);

  /**
   * Maneja selección de archivos (comprobante o recibo)
   */
  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>, fileType: "comprobante" | "recibo") => {
      const file = e.target.files?.[0];
      if (!file) return;

      // Validar tipo (solo imágenes)
      if (!isValidImageFile(file)) {
        const fileType_readable = fileType === "comprobante" ? "Comprobante" : "Recibo";
        setErrors((prev) => ({
          ...prev,
          [`${fileType}_error` as any]: `Solo se permiten imágenes (JPG, PNG, GIF, WebP) para ${fileType_readable}`,
        }));
        return;
      }

      // Validar tamaño (máx 5 MB)
      if (!isValidFileSize(file)) {
        const fileType_readable = fileType === "comprobante" ? "Comprobante" : "Recibo";
        setErrors((prev) => ({
          ...prev,
          [`${fileType}_error` as any]: `${fileType_readable} supera el tamaño máximo de 5 MB`,
        }));
        return;
      }

      // Crear preview URL
      const previewUrl = URL.createObjectURL(file);

      setForm((prev) => ({
        ...prev,
        [`${fileType}_file` as keyof FormData]: file,
        [`${fileType}_preview` as keyof FormData]: previewUrl,
      }));

      // Limpiar error
      setErrors((prev) => {
        const copy = { ...prev };
        delete (copy as any)[`${fileType}_error`];
        return copy;
      });
    },
    []
  );

  // =========================================================================
  // VALIDATION
  // =========================================================================

  const validateForm = useCallback((): boolean => {
    const nextErrors: FormErrors = {};

    // Período requerido
    if (!form.periodo) {
      nextErrors.periodo = "El período es obligatorio";
    }

    // Monto pagado requerido (será igual a monto_esperado automáticamente)
    if (!form.monto_pagado || Number(form.monto_pagado) <= 0) {
      nextErrors.monto_pagado = "Monto requerido (> 0)";
    }

    // Fecha de pago requerida
    if (!form.fecha_pago) {
      nextErrors.fecha_pago = "Fecha de pago obligatoria";
    }

    // Tipo de pago requerido
    if (!form.tipo_pago_id) {
      nextErrors.tipo_pago_id = "Tipo de pago requerido";
    }

    // Notas requeridas
    if (!form.notas || form.notas.trim().length === 0) {
      nextErrors.notas = "Notas requeridas";
    } else if (form.notas.length > BR.pago.notas.max) {
      nextErrors.notas = `Máximo ${BR.pago.notas.max} caracteres`;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, [form]);

  // =========================================================================
  // FORM SUBMISSION
  // =========================================================================

  const handleSubmit = useCallback(
    async (e: React.FormEvent): Promise<Pago | null> => {
      e.preventDefault();
      if (saving) return null;

      if (!validateForm()) {
        toast.error("Revisa los campos marcados");
        return null;
      }

      // Si es CREATE, mostrar confirmación
      if (!editingId) {
        setPendingSubmitData({
          periodo: form.periodo,
          fecha_pago: form.fecha_pago,
          monto_esperado: Number(form.monto_esperado),
          monto_pagado: Number(form.monto_pagado),
          metodo: form.metodo,
          estado_id: Number(form.estado_id),
          notas: form.notas,
          tipo_pago_id: form.tipo_pago_id ? Number(form.tipo_pago_id) : null,
        });
        setShowConfirmCreate(true);
        return null;
      }

      // Si es UPDATE, enviar directamente
      setSaving(true);
      try {
        const payload: any = {
          periodo: form.periodo,
          fecha_pago: form.fecha_pago || null,
          monto_esperado: Number(form.monto_esperado),
          monto_pagado: Number(form.monto_pagado),
          metodo: form.metodo,
          estado_id: Number(form.estado_id),
          notas: form.notas,
          tipo_pago_id: form.tipo_pago_id ? Number(form.tipo_pago_id) : null,
        };

        // Si hay archivos nuevos, enviar multipart/form-data
        let res: Response;
        if (form.comprobante_file || form.recibo_file) {
          const fd = new FormData();
          Object.keys(payload).forEach((k) => {
            fd.append(k, String(payload[k]));
          });
          if (form.comprobante_file) {
            fd.append("comprobante", form.comprobante_file);
          }
          if (form.recibo_file) {
            fd.append("recibo", form.recibo_file);
          }
          res = await apiFetch(`/api/pagos/${editingId}`, {
            method: "PUT",
            body: fd,
          });
        } else {
          res = await apiFetch(`/api/pagos/${editingId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
        }

        if (!res.ok) {
          throw new Error(await res.text());
        }

        const actualizado = await res.json();
        toast.success("Pago actualizado");
        closeModal();
        return actualizado;
      } catch (e: any) {
        toast.error(getErrorMessage(e, "Error al guardar"));
        return null;
      } finally {
        setSaving(false);
      }
    },
    [saving, form, editingId, validateForm, closeModal]
  );

  /**
   * Confirma y crea el pago
   */
  const confirmSubmit = useCallback(
    async (contratoIdSubmit: number): Promise<Pago | null> => {
      if (!pendingSubmitData) return null;
      setSaving(true);
      try {
        const payload: any = {
          contrato_id: contratoIdSubmit,
          ...pendingSubmitData,
        };

        // Si hay archivos, enviar multipart/form-data
        let res: Response;
        if (form.comprobante_file || form.recibo_file) {
          const fd = new FormData();
          Object.keys(payload).forEach((k) => {
            fd.append(k, String(payload[k]));
          });
          if (form.comprobante_file) {
            fd.append("comprobante", form.comprobante_file);
          }
          if (form.recibo_file) {
            fd.append("recibo", form.recibo_file);
          }
          res = await apiFetch(`/api/pagos`, {
            method: "POST",
            body: fd,
          });
        } else {
          res = await apiFetch(`/api/pagos`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
        }

        if (!res.ok) {
          throw new Error(await res.text());
        }

        const created = await res.json();
        toast.success("Pago creado");
        setShowConfirmCreate(false);
        setPendingSubmitData(null);
        closeModal();
        return created;
      } catch (e: any) {
        toast.error(getErrorMessage(e, "Error al crear pago"));
        return null;
      } finally {
        setSaving(false);
      }
    },
    [pendingSubmitData, form.comprobante_file, form.recibo_file, closeModal]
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
    handlePeriodoChange,
    handleFileChange,
    handleSubmit,
    confirmSubmit,
    validateForm,
  };
}
