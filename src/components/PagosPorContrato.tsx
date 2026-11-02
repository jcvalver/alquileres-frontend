import { useEffect, useState, useRef } from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "../components/ui/select";
import { cn, isSafeUrl } from "../lib/utils"; // utilidad de shadcn para combinar clases
import { XCircle, Home, Wrench, Zap, Download, Eye, Copy, FileText } from "lucide-react";
import { API_BASE_URL } from "../config/env";
import { useAuth } from "../contexts/AuthProvider";
import { apiFetch } from "../lib/api";
import { getErrorMessage } from "../lib/errors";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { es } from "date-fns/locale";
import { toZonedTime } from "date-fns-tz";

interface EstadoPago {
  id: number;
  nombre: string;
}

interface TipoPago {
  id: number;
  nombre: string;
  contrato_id?: number | null;
}

interface Pago {
  id: number;
  periodo: string;
  fecha_pago?: string;
  monto_esperado: number;
  monto_pagado?: number;
  metodo: string;
  estado_id: number; //in
  estado?: { id: number; nombre: string }; //out
  notas?: string;
  tipo_pago_id?: number;
  tipo_pago?: { id: number; nombre: string };
  comprobante_pago?: string; // ruta relativa guardada en BD
    comprobante_url?: string; // campo de salida para preview
    // recibo: otro archivo asociado al pago (ej. recibo con monto)
    recibo_pago?: string; // ruta relativa guardada en BD
    recibo_url?: string; // campo de salida para preview
}

interface ContratoPagos {
  contrato_id: number;
  inquilino: string;
  departamento: string;
  estado_contrato?: { nombre?: string | null };
  pagos: Pago[];
}

// Helper function to generate contract code
const generateContratoCode = (id: number) => `C-${String(id).padStart(5, '0')}`;

// Helper to determine if tipo_pago is "alquiler" (case-insensitive)
const isAlquiler = (tipoNombre?: string): boolean => {
  if (!tipoNombre) return false;
  const normalized = tipoNombre.toLowerCase();
  return normalized.includes("alquiler") || normalized.includes("renta");
};

export default function PagosPorContrato() {
  const [data, setData] = useState<ContratoPagos[]>([]);
  const [loading, setLoading] = useState(true);
  const [openAccordion, setOpenAccordion] = useState<string | undefined>(
    undefined
  );
  const [nuevoPago, setNuevoPago] = useState<{ [key: number]: Partial<Pago> }>(
    {}
  );
  // editandoPago/state removed — editing now handled via modal (handleSaveModal)
  const [estados, setEstados] = useState<EstadoPago[]>([]);

  const [tipos, setTipos] = useState<TipoPago[]>([]);
  // active tipo tab por contrato: 'all' | tipoId
  const [activeTipoTab, setActiveTipoTab] = useState<
    { [contratoId: number]: number | "all" }
  >({});

  const API_URL = API_BASE_URL;

  const { role } = useAuth();
  const writeEnabled = role === "admin" || role === "propietario";

  // Limits for uploads
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

  // Normalize comprobante URLs returned by backend. If the backend returns a
  // relative path like '/uploads/...' the browser will resolve it against the
  // frontend origin (http://localhost:5173) which is wrong. Ensure we return
  // a full URL pointing to the backend host.
  const ensureAbsoluteUrl = (u?: string | null | undefined) => {
    if (!u) return undefined;
    const s = String(u).trim();
    if (!s) return undefined;
    if (/^https?:\/\//i.test(s) || s.startsWith("//")) return s;
    // If path starts with a slash use it directly after API_URL, otherwise join with '/'
    return s.startsWith("/") ? `${API_URL}${s}` : `${API_URL}/${s}`;
  };

  const [downloadingIds, setDownloadingIds] = useState<number[]>([]);
  const [downloadingReciboIds, setDownloadingReciboIds] = useState<number[]>([]);

  const httpErrorMessage = async (
    res: Response,
    action: string,
    opts: { forbiddenMessage?: string } = {}
  ) => {
    const text = await res.text().catch(() => "");
    if (res.status === 401) {
      return "Tu sesión expiró. Vuelve a iniciar sesión.";
    }
    if (res.status === 403) return opts.forbiddenMessage ?? "No tenés permisos.";
    return `${action} (${res.status})${text ? `: ${text}` : ""}`;
  };

  // ...existing code...

  const getFileNameFromContentDisposition = (cd?: string | null) => {
    if (!cd) return null;
    // ejemplos: attachment; filename="foo.jpg" OR filename*=UTF-8''foo.jpg
    const fileNameStar = cd.match(/filename\*=UTF-8''([^;\n\r]*)/i);
    if (fileNameStar && fileNameStar[1]) return decodeURIComponent(fileNameStar[1]);
    const fileName = cd.match(/filename="?([^";]+)"?/i);
    if (fileName && fileName[1]) return fileName[1];
    return null;
  };

  const getFileNameFromUrl = (u?: string | null | undefined) => {
    if (!u) return null;
    try {
      const parts = String(u).split("/").filter(Boolean);
      return parts[parts.length - 1] || null;
    } catch {
      return null;
    }
  };

  const downloadRecibo = async (p: Pago) => {
    const url = ensureAbsoluteUrl(p.recibo_url) ?? (p.recibo_pago ? `${API_URL}/${p.recibo_pago}` : null);
    if (!url) {
      showToast('No hay recibo disponible para descargar', 'error');
      return;
    }

    try {
      setDownloadingReciboIds((s) => [...s, p.id]);
      const res = await fetch(url, { method: 'GET', credentials: 'omit' });
      if (!res.ok) throw new Error(`Error al descargar recibo: ${res.status}`);
      const blob = await res.blob();
      const cd = res.headers.get('Content-Disposition');
      let filename = getFileNameFromContentDisposition(cd) || (p.recibo_pago ? p.recibo_pago.split('/').pop() : `recibo_${p.id}`);
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename || `recibo_${p.id}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err: any) {
      console.error('Error descargando recibo:', err);
      showToast(getErrorMessage(err, 'Error al descargar recibo'), 'error');
    } finally {
      setDownloadingReciboIds((s) => s.filter((id) => id !== p.id));
    }
  };

  const downloadComprobante = async (p: Pago) => {
    const url = ensureAbsoluteUrl(p.comprobante_url) ?? (p.comprobante_pago ? `${API_URL}/${p.comprobante_pago}` : null);
    if (!url) {
      showToast('No hay comprobante disponible para descargar', 'error');
      return;
    }

    try {
      setDownloadingIds((s) => [...s, p.id]);
      const res = await fetch(url, {
        method: 'GET',
        // no enviar credenciales (cookies) para evitar bloqueo CORS cuando el backend responde
        // con Access-Control-Allow-Origin: *. Si tu backend requiere cookies, cambia la
        // configuración CORS en el servidor y usa 'include' aquí.
        credentials: 'omit',
      });

      if (!res.ok) throw new Error(`Error al descargar: ${res.status}`);

      const blob = await res.blob();
      const cd = res.headers.get('Content-Disposition');
      let filename = getFileNameFromContentDisposition(cd) || (p.comprobante_pago ? p.comprobante_pago.split('/').pop() : `comprobante_${p.id}`);

      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename || `comprobante_${p.id}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err: any) {
      console.error('Error descargando comprobante:', err);
      showToast(getErrorMessage(err, 'Error al descargar comprobante'), 'error');
    } finally {
      setDownloadingIds((s) => s.filter((id) => id !== p.id));
    }
  };

  // Guardar edición desde modal
  const handleSaveModal = async (
    pagoId: number,
    contratoId: number,
    form: Partial<Pago> & { comprobante_file?: File; comprobante_preview?: string; recibo_file?: File; recibo_preview?: string }
  ) => {
    // construir payload similar a handleGuardarEdicion
    const contrato = data.find((c) => c.contrato_id === contratoId);
    const pagoOriginal = contrato?.pagos.find((p) => p.id === pagoId);
    if (!pagoOriginal) {
      showToast("Pago original no encontrado", "error");
      return;
    }

    const payload: any = {
      periodo: form.periodo ?? pagoOriginal.periodo,
      fecha_pago: form.fecha_pago ?? pagoOriginal.fecha_pago ?? null,
      monto_esperado: form.monto_esperado ?? pagoOriginal.monto_esperado,
      monto_pagado: form.monto_pagado ?? pagoOriginal.monto_pagado ?? 0,
      metodo: form.metodo ?? pagoOriginal.metodo,
      estado_id: form.estado_id ?? pagoOriginal.estado_id ?? pagoOriginal.estado?.id ?? 1,
      notas: form.notas ?? pagoOriginal.notas ?? "",
      tipo_pago_id: form.tipo_pago_id ?? pagoOriginal.tipo_pago_id ?? pagoOriginal.tipo_pago?.id ?? null,
    };

    // normalizar tipos
    if (payload.monto_esperado !== undefined) payload.monto_esperado = Number(payload.monto_esperado);
    if (payload.monto_pagado !== undefined) payload.monto_pagado = Number(payload.monto_pagado);
    if (payload.estado_id !== undefined) payload.estado_id = Number(payload.estado_id);
    if (payload.tipo_pago_id !== undefined) payload.tipo_pago_id = payload.tipo_pago_id === null ? null : Number(payload.tipo_pago_id);

    try {
      // Extra validation: block save if inline errors exist
      if ((form as any).comprobante_error || (form as any).recibo_error) {
        showToast("Corrige los errores en los archivos adjuntos antes de guardar", "error");
        return;
      }

      // Re-validate files to guard against DOM manipulation
      const validateFileSafely = (f: File | undefined, field: 'comprobante' | 'recibo') => {
        if (!f) return true;
        if (!f.type.startsWith('image/')) {
          setModalForm((prev) => ({ ...prev, [`${field}_error`]: `Solo se permiten imágenes para el ${field}` } as any));
          return false;
        }
        if (f.size > MAX_FILE_SIZE) {
          setModalForm((prev) => ({ ...prev, [`${field}_error`]: `El ${field} supera el tamaño máximo de 5 MB` } as any));
          return false;
        }
        return true;
      };

      if (!validateFileSafely(form.comprobante_file as File | undefined, 'comprobante')) return;
      if (!validateFileSafely(form.recibo_file as File | undefined, 'recibo')) return;
      let res: Response;
      if (form.comprobante_file || form.recibo_file) {
        const fd = new FormData();
        Object.keys(payload).forEach((k) => {
          const v = (payload as any)[k];
          if (v !== undefined && v !== null) fd.append(k, String(v));
        });
        if (form.comprobante_file) fd.append("comprobante", form.comprobante_file);
        if (form.recibo_file) fd.append("recibo", form.recibo_file);

  res = await apiFetch(`/api/pagos/${pagoId}`, { method: "PUT", body: fd });
      } else {
        res = await apiFetch(`/api/pagos/${pagoId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        throw new Error(
          await httpErrorMessage(res, "Error al actualizar pago", {
            forbiddenMessage: "No tenés permisos para actualizar pagos.",
          })
        );
      }

  const actualizado = await res.json();
  const estadoActualizado = estados.find((e) => e.id === actualizado.estado_id);
  const tipoActualizado = tipos.find((t) => t.id === actualizado.tipo_pago_id);

      setData((prev) =>
        prev.map((c) =>
          c.contrato_id === contratoId
            ? {
                ...c,
                pagos: c.pagos.map((p) =>
                  p.id === pagoId
                    ? {
                        ...p,
                        ...actualizado,
                        estado_id: actualizado.estado_id,
                        estado: estadoActualizado ? { id: estadoActualizado.id, nombre: estadoActualizado.nombre } : p.estado,
                        tipo_pago_id: actualizado.tipo_pago_id,
                        tipo_pago: tipoActualizado ? { id: tipoActualizado.id, nombre: tipoActualizado.nombre } : p.tipo_pago,
                        comprobante_pago: (actualizado as any).comprobante_pago,
                        comprobante_url: ensureAbsoluteUrl((actualizado as any).comprobante_url) ?? ((actualizado as any).comprobante_pago ? `${API_URL}/${(actualizado as any).comprobante_pago}` : undefined),
                        recibo_pago: (actualizado as any).recibo_pago,
                        // If server didn't return a recibo URL, prefer the freshly uploaded preview from the modal
                        recibo_url:
                          ensureAbsoluteUrl((actualizado as any).recibo_url) ??
                          ((actualizado as any).recibo_pago ? `${API_URL}/${(actualizado as any).recibo_pago}` : undefined) ??
                          (form.recibo_preview ?? undefined),
                      }
                    : p
                ),
              }
            : c
        )
      );

      // limpiar modal preview si existia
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
      setModalContratoId(null);
      setModalForm({});
      setModalEditingPagoId(null);
    } catch (err: any) {
      console.error("Error en handleSaveModal:", err);
      showToast(getErrorMessage(err, "Error al guardar cambios"), "error");
    }
  };

  // Modal para nuevo pago
  const [modalOpen, setModalOpen] = useState(false);
  const [modalContratoId, setModalContratoId] = useState<number | null>(null);
  const [modalTipos, setModalTipos] = useState<TipoPago[]>([]);
  const [modalForm, setModalForm] = useState<
    Partial<Pago> & { comprobante_file?: File; comprobante_preview?: string; recibo_file?: File; recibo_preview?: string; comprobante_error?: string; recibo_error?: string }
  >({});
  const [modalEditingPagoId, setModalEditingPagoId] = useState<number | null>(null);
  // View-only modal state
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewPago, setViewPago] = useState<Pago | null>(null);
  const [viewContratoId, setViewContratoId] = useState<number | null>(null);
  // simple toast notifications
  const [toast, setToast] = useState<{ show: boolean; message: string; type?: "success" | "error" }>({
    show: false,
    message: "",
    type: "success",
  });

  const showToast = (message: string, type: "success" | "error" = "success", duration = 3000) => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((t) => ({ ...t, show: false })), duration);
  };
  // helper to copy text to clipboard with feedback
  const copyToClipboard = async (text?: string | null) => {
    if (!text) {
      showToast("No hay enlace para copiar", "error");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast("Enlace copiado al portapapeles", "success");
    } catch (err) {
      console.error("No se pudo copiar al portapapeles:", err);
      showToast("No se pudo copiar", "error");
    }
  };
  const modalRef = useRef<HTMLDivElement | null>(null);

  // Close view modal with Escape key
  useEffect(() => {
    if (!viewModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setViewModalOpen(false);
        setViewPago(null);
        setViewContratoId(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [viewModalOpen]);

  // Esc to close and autofocus first field when modal opens
  useEffect(() => {
    if (!modalOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  // Helpers para evitar shift de zona horaria al parsear YYYY-MM-DD
  const parseISOToLocalDate = (raw?: string | null): Date | null => {
    if (!raw) return null;

    let iso = raw.trim();

    // Si es timestamp numérico (ms desde epoch)
    if (/^\d+$/.test(iso)) {
      const ts = Number(iso);
      if (!Number.isNaN(ts)) return new Date(ts);
    }

    // Si viene ISO datetime con zona (ej: 2026-10-01T00:00:00.000Z)
    // Convertir UTC → Zona Perú
    if (iso.includes("T")) {
      try {
        const utcDate = new Date(iso);
        if (!isNaN(utcDate.getTime())) {
          const limaDate = toZonedTime(utcDate, 'America/Lima');
          return limaDate;
        }
      } catch (e) {
        // Continuar con fallback
      }
      iso = iso.split("T")[0];
    }

    const parts = iso.split("-").map((p) => Number(p));

    // YYYY-MM
    if (parts.length === 2 && parts.every((n) => !Number.isNaN(n))) {
      const [y, m] = parts;
      return new Date(y, m - 1, 1);
    }

    // YYYY-MM-DD
    if (parts.length >= 3 && parts.slice(0, 3).every((n) => !Number.isNaN(n))) {
      const [y, m, d] = parts;
      return new Date(y, m - 1, d);
    }

    // Fallback: intentar Date constructor
    const fallback = new Date(raw);
    return isNaN(fallback.getTime()) ? null : fallback;
  };

  const formatDateToISO = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  // Formatea una fecha para presentación DD/MM/YYYY evitando problemas de zona horaria
  const formatDateDisplay = (raw?: string | null) => {
    if (!raw) return "-";
    const d = parseISOToLocalDate(raw);
    if (!d) return String(raw).slice(0, 10) || "-";
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  // Formatea periodo como "OCT. 2026" (en español), usando zona de Perú
  const formatPeriodoShort = (raw?: string | null) => {
    if (!raw) return "-";
    const d = parseISOToLocalDate(raw);
    if (!d) return String(raw).slice(0, 7) || "-";
    // Obtener abreviatura de mes en español (p. ej. "oct")
    const short = new Intl.DateTimeFormat('es-PE', { month: 'short' }).format(d);
    const cap = short.charAt(0).toUpperCase() + short.slice(1).toLowerCase();
    return `${cap}. ${d.getFullYear()}`;
  };

  // Formatea número a moneda en soles (S/) con dos decimales
  const formatCurrencySol = (value?: number | null) => {
    if (value === undefined || value === null) return "-";
    try {
      return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value));
    } catch (e) {
      return `S/ ${Number(value).toFixed(2)}`;
    }
  };

  // Formatea bytes a cadena legible (ej. 1.2 MB)
  const formatFileSize = (bytes?: number) => {
    if (!bytes || bytes <= 0) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    const v = bytes / Math.pow(1024, i);
    return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
  };

  // 🔹 Cargar pagos agrupados
  useEffect(() => {
    apiFetch(`/api/pagos/agrupados`)
      .then((res) => res.json())
      .then((raw: ContratoPagos[]) => {
        // Normalizar comprobante_url en los datos iniciales para evitar que
        // rutas relativas se resuelvan contra el host del frontend.
        const normalized = (raw || []).map((c) => ({
          ...c,
          pagos: (c.pagos || []).map((p) => ({
            ...p,
            comprobante_url: ensureAbsoluteUrl(p.comprobante_url) ?? (p.comprobante_pago ? `${API_URL}/${p.comprobante_pago}` : undefined),
            recibo_url: ensureAbsoluteUrl((p as any).recibo_url) ?? ((p as any).recibo_pago ? `${API_URL}/${(p as any).recibo_pago}` : undefined),
          })),
        }));
        setData(normalized);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // 🔹 Cargar estados de pago
  useEffect(() => {
    apiFetch(`/api/estadosPago`)
      .then((res) => res.json())
      .then(setEstados)
      .catch(console.error);
  }, []);

   // 🔹 Cargar tipos de pago (puede filtrar por contrato en backend; aquí traemos todos)
  useEffect(() => {
    apiFetch(`/api/tiposPago`)
      .then((res) => res.json())
      .then((list: TipoPago[]) => setTipos(list || []))
      .catch(console.error);
  }, []);

  // 🔹 Agregar nuevo pago
  const handleAgregarPago = async (contratoId: number, form?: Partial<Pago>) => {
    if (!writeEnabled) {
      showToast("Solo lectura: no tenés permisos para crear pagos", "error");
      return;
    }
    const pago = (form as any) ?? nuevoPago[contratoId];
    
    const tipoSeleccionado = tipos.find((t) => t.id === pago.tipo_pago_id);
    
    // Auto-fill monto_esperado según tipo
    if (isAlquiler(tipoSeleccionado?.nombre)) {
      // Para alquiler, usar monto_pagado como referencia
      if (!pago?.monto_esperado) {
        pago.monto_esperado = pago.monto_pagado;
      }
    } else {
      // Para otros tipos, usar el monto_pagado como monto_esperado
      pago.monto_esperado = pago.monto_pagado;
    }
    
    if (!pago?.monto_esperado || Number(pago.monto_esperado) <= 0) {
      showToast("Completa los campos requeridos (tipo, monto pagado, fecha)", "error");
      return;
    }

    if (!pago?.periodo || pago.monto_pagado === undefined || !pago?.fecha_pago) {
      showToast("Completa período, monto pagado y fecha de pago", "error");
      return;
    }

    // Extra validation: if inline errors exist, block submit
    if ((form as any)?.comprobante_error || (form as any)?.recibo_error) {
      showToast("Corrige los errores en los archivos adjuntos antes de guardar", "error");
      return;
    }

    // Re-validate files server-side (client-side guard in case DOM was manipulated)
    const validateFileSafely = (f: File | undefined, field: "comprobante" | "recibo") => {
      if (!f) return true;
      if (!f.type.startsWith("image/")) {
        setModalForm((prev) => ({ ...prev, [`${field}_error`]: `Solo se permiten imágenes para el ${field}` } as any));
        return false;
      }
      if (f.size > MAX_FILE_SIZE) {
        setModalForm((prev) => ({ ...prev, [`${field}_error`]: `El ${field} supera el tamaño máximo de 5 MB` } as any));
        return false;
      }
      return true;
    };

    if (!validateFileSafely(pago.comprobante_file as File | undefined, 'comprobante')) return;
    if (!validateFileSafely(pago.recibo_file as File | undefined, 'recibo')) return;

    try {
      let res: Response;
      // si hay algún archivo (comprobante o recibo), enviamos multipart/form-data
      if (pago.comprobante_file || pago.recibo_file) {
        const fd = new FormData();
        fd.append("contrato_id", String(contratoId));
        fd.append("periodo", String(pago.periodo));
        fd.append("fecha_pago", pago.fecha_pago || "");
        fd.append("monto_esperado", String(pago.monto_esperado));
        fd.append("monto_pagado", String(pago.monto_pagado ?? 0));
        fd.append("metodo", pago.metodo || "efectivo");
        fd.append("estado_id", String(pago.estado_id || 1));
        fd.append("notas", pago.notas || "");
        fd.append("tipo_pago_id", String(pago.tipo_pago_id ?? ""));
        if (pago.comprobante_file) fd.append("comprobante", pago.comprobante_file);
        if (pago.recibo_file) fd.append("recibo", pago.recibo_file);

        res = await apiFetch(`/api/pagos`, {
          method: "POST",
          body: fd,
        });
      } else {
        res = await apiFetch(`/api/pagos`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contrato_id: contratoId,
            periodo: pago.periodo,
            fecha_pago: pago.fecha_pago || null,
            monto_esperado: pago.monto_esperado,
            monto_pagado: pago.monto_pagado || 0,
            metodo: pago.metodo || "efectivo",
            estado_id: pago.estado_id || 1,
            notas: pago.notas || "",
            tipo_pago_id: pago.tipo_pago_id ?? null,
          }),
        });
      }

  if (!res.ok) {
        throw new Error(
          await httpErrorMessage(res, "Error al agregar pago", {
            forbiddenMessage: "No tenés permisos para registrar pagos.",
          })
        );
      }

  const pagoCreado = await res.json();
  const estadoCreado = estados.find((e) => e.id === pagoCreado.estado_id);
  const tipoCreado = tipos.find((t) => t.id === pagoCreado.tipo_pago_id);

      // ✅ Agregar pago al contrato correspondiente
      setData((prev) =>
        prev.map((c) =>
          c.contrato_id === contratoId
            ? {
                ...c,
                pagos: [
                  ...c.pagos,
                    {
                      ...pagoCreado,
                      estado: estadoCreado
                        ? { id: estadoCreado.id, nombre: estadoCreado.nombre }
                        : { id: 1, nombre: "Pendiente" },
                      tipo_pago: tipoCreado
                        ? { id: tipoCreado.id, nombre: tipoCreado.nombre }
                        : undefined,
                      comprobante_pago: pagoCreado.comprobante_pago,
                      comprobante_url: ensureAbsoluteUrl(pagoCreado.comprobante_url) ?? (pagoCreado.comprobante_pago ? `${API_URL}/${pagoCreado.comprobante_pago}` : undefined),
                      recibo_pago: pagoCreado.recibo_pago,
                      // If backend didn't return recibo_url, use modal preview object URL as provisional URL
                      recibo_url:
                        ensureAbsoluteUrl(pagoCreado.recibo_url) ??
                        (pagoCreado.recibo_pago ? `${API_URL}/${pagoCreado.recibo_pago}` : undefined) ??
                        (modalForm.recibo_preview ?? undefined),
                    },
                ],
              }
            : c
        )
      );

      // ✅ Limpiar solo el formulario de ese contrato
      setNuevoPago((prev) => ({ ...prev, [contratoId]: {} }));

      // cerrar modal si estaba abierto
  // liberar preview si existe
      if (modalForm.comprobante_preview) URL.revokeObjectURL(modalForm.comprobante_preview);
      if (modalForm.recibo_preview) URL.revokeObjectURL(modalForm.recibo_preview);
  setModalOpen(false);
  setModalContratoId(null);
  setModalForm({});
  showToast("Pago agregado correctamente", "success");
    } catch (error: any) {
      console.error("Error en handleAgregarPago:", error);
      showToast(getErrorMessage(error, "Error al agregar el pago"), "error");
    }
  };

  const openModalForContrato = (contratoId: number) => {
    if (!writeEnabled) {
      showToast("Solo lectura", "error");
      return;
    }
    const availableForContrato = tipos.filter(
      (t) => !t.contrato_id || t.contrato_id === contratoId
    );
    setModalTipos(availableForContrato);
    
    // Get saved form or start fresh
    const savedForm = nuevoPago[contratoId] ?? {};
    
    // If no tipo_pago selected yet, pre-select alquiler if available
    if (!savedForm.tipo_pago_id) {
      const alquilerTipo = availableForContrato.find((t) => isAlquiler(t.nombre));
      if (alquilerTipo) {
        savedForm.tipo_pago_id = alquilerTipo.id;
      }
    }
    
    setModalForm(savedForm);
    setModalContratoId(contratoId);
    setModalEditingPagoId(null);
    setModalOpen(true);
  };

  const openEditModal = (p: Pago, contratoId: number) => {
    if (!writeEnabled) {
      showToast("Solo lectura", "error");
      return;
    }
    const availableForContrato = tipos.filter(
      (t) => !t.contrato_id || t.contrato_id === contratoId
    );
    setModalTipos(availableForContrato);
    // prefills modal form with pago data; allow preview from server url
    setModalForm({
      periodo: p.periodo,
      fecha_pago: p.fecha_pago ? String(p.fecha_pago).slice(0, 10) : "",
      monto_esperado: p.monto_esperado,
      monto_pagado: p.monto_pagado ?? 0,
      metodo: p.metodo,
      estado_id: p.estado_id ?? p.estado?.id,
      notas: p.notas,
      tipo_pago_id: p.tipo_pago_id ?? p.tipo_pago?.id,
      // When editing, prefer the server-provided preview URL so existing comprobantes are visible
      comprobante_preview: undefined,
      comprobante_url: ensureAbsoluteUrl(p.comprobante_url) ?? (p.comprobante_pago ? `${API_URL}/${p.comprobante_pago}` : undefined),
      recibo_preview: undefined,
      recibo_url: ensureAbsoluteUrl((p as any).recibo_url) ?? ((p as any).recibo_pago ? `${API_URL}/${(p as any).recibo_pago}` : undefined),
    });
    setModalContratoId(contratoId);
    setModalEditingPagoId(p.id);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (modalForm.comprobante_preview) {
      try {
        URL.revokeObjectURL(modalForm.comprobante_preview);
      } catch {}
    }
    if (modalForm.recibo_preview) {
      try {
        URL.revokeObjectURL(modalForm.recibo_preview);
      } catch {}
    }
    setModalOpen(false);
    setModalContratoId(null);
    setModalForm({});
  };

  // Inline edit handler removed — editing is now handled via the modal (handleSaveModal)

  // 🔹 Eliminar pago
  const handleEliminarPago = async (pagoId: number, contratoId: number) => {
    if (!writeEnabled) {
      showToast("Solo lectura: no tenés permisos para eliminar pagos", "error");
      return;
    }
    if (!confirm("¿Seguro que deseas eliminar este pago?")) return;
    const res = await apiFetch(`/api/pagos/${pagoId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setData((prev) =>
        prev.map((c) =>
          c.contrato_id === contratoId
            ? { ...c, pagos: c.pagos.filter((p) => p.id !== pagoId) }
            : c
        )
      );
    } else {
      showToast(
        await httpErrorMessage(res, "Error al eliminar pago", {
          forbiddenMessage: "No tenés permisos para eliminar pagos.",
        }),
        "error"
      );
    }
  };

  // Función para obtener el color segun el estado
  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case "Pagado":
        return "bg-green-100 text-green-800 border-green-300";
      case "Pendiente":
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "Vencido":
        return "bg-red-100 text-red-800 border-red-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  if (loading) return <p className="text-center mt-6 text-gray-500">Cargando pagos...</p>;

  return (
    <div className="max-w-6xl mx-auto mt-6 px-2 sm:px-0">
      {/* Toast container */}
      <div className="fixed top-4 right-4 z-50">
        {toast.show && (
          <div
            className={cn(
              "px-4 py-2 rounded shadow-lg text-sm",
              toast.type === "success" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"
            )}
          >
            {toast.message}
          </div>
        )}

        {/* View-only modal (muestra detalles del pago) */}
        {viewModalOpen && viewPago && viewContratoId !== null && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) {
                setViewModalOpen(false);
                setViewPago(null);
                setViewContratoId(null);
              }
            }}
          >
            <div className="absolute inset-0 bg-black/40" />
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-lg p-6 z-10 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Detalles del pago</h3>
                <button
                  onClick={() => {
                    setViewModalOpen(false);
                    setViewPago(null);
                    setViewContratoId(null);
                  }}
                  aria-label="Cerrar vista"
                  className="text-gray-500 hover:text-gray-700"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block text-xs text-gray-500">Periodo</label>
                  <div className="text-sm">{formatPeriodoShort(viewPago.periodo)}</div>
                </div>

                <div>
                  <label className="block text-xs text-gray-500">Fecha de pago</label>
                  <div className="text-sm">{formatDateDisplay(viewPago.fecha_pago)}</div>
                </div>


                <div>
                  <label className="block text-xs text-gray-500">Monto pagado</label>
                  <div className="text-sm">{viewPago.monto_pagado !== undefined && viewPago.monto_pagado !== null ? formatCurrencySol(viewPago.monto_pagado) : '-'}</div>
                </div>

                <div>
                  <label className="block text-xs text-gray-500">Estado</label>
                  <div className="text-sm">{viewPago.estado?.nombre ?? '-'}</div>
                </div>

                <div>
                  <label className="block text-xs text-gray-500">Tipo</label>
                  <div className="text-sm">{viewPago.tipo_pago?.nombre ?? '-'}</div>
                </div>

                {/* Monto esperado y Método removed from detail view as requested */}

                {/* Comentarios moved below attachments */}

                {/* Mostrar recibo y comprobante verticalmente (Recibo primero) */}
                <div className="mt-2 flex flex-col gap-6">
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500">Recibo</label>
                    {viewPago.recibo_url || viewPago.recibo_pago ? (
                      (() => {
                        const src = ensureAbsoluteUrl((viewPago as any).recibo_url) ?? ((viewPago as any).recibo_pago ? `${API_URL}/${(viewPago as any).recibo_pago}` : undefined);
                        const isPdf = src ? /\.pdf$/i.test(src) : false;
                        const name = getFileNameFromUrl(src) || "recibo";
                        const isProvisional = src ? String(src).startsWith("blob:") : false;
                        return (
                          <div className="mt-2">
                            {isPdf ? (
                              <div className="flex items-center gap-3">
                                <FileText className="w-5 h-5 text-indigo-600" />
                                <div className="flex flex-col">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium">{name}</span>
                                    {isProvisional ? (
                                      <span className="text-xs bg-yellow-100 text-yellow-800 rounded px-1 py-0.5">Provisional</span>
                                    ) : null}
                                  </div>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Button size="sm" onClick={() => downloadRecibo(viewPago)} disabled={downloadingReciboIds.includes(viewPago.id)} title="Descargar recibo" className="bg-indigo-50 text-indigo-700">
                                      <FileText className="w-4 h-4" />
                                    </Button>
                                    <Button size="sm" onClick={() => copyToClipboard(src)} title="Copiar enlace">
                                      <Copy className="w-4 h-4" />
                                    </Button>
                                    {isSafeUrl(src) ? (
                                      <a href={src} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                                        Abrir
                                      </a>
                                    ) : (
                                      <span className="text-sm text-gray-400">Enlace inválido</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="relative inline-block">
                                  <img src={src} alt="Recibo" className="w-16 h-12 object-cover border rounded" />
                                  {isProvisional ? (
                                    <span className="absolute top-0 right-0 text-xs bg-yellow-100 text-yellow-800 rounded px-1 py-0.5">Provisional</span>
                                  ) : null}
                                </div>
                                <div className="flex items-center gap-2 mt-2">
                                  <Button size="sm" onClick={() => downloadRecibo(viewPago)} disabled={downloadingReciboIds.includes(viewPago.id)} title="Descargar recibo" className="bg-indigo-50 text-indigo-700">
                                    <FileText className="w-4 h-4" />
                                  </Button>
                                  <Button size="sm" onClick={() => copyToClipboard(src)} title="Copiar enlace">
                                    <Copy className="w-4 h-4" />
                                  </Button>
                                  {isSafeUrl(src) ? (
                                    <a href={src} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                                      Abrir
                                    </a>
                                  ) : (
                                    <span className="text-sm text-gray-400">Enlace inválido</span>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      <div className="text-sm text-gray-400">—</div>
                    )}
                  </div>

                  <div className="flex-1">
                    <label className="block text-xs text-gray-500">Comprobante</label>
                    {viewPago.comprobante_url || viewPago.comprobante_pago ? (
                      (() => {
                        const src = ensureAbsoluteUrl(viewPago.comprobante_url) ?? (viewPago.comprobante_pago ? `${API_URL}/${viewPago.comprobante_pago}` : undefined);
                        return (
                          <div className="mt-2">
                            <img src={src} alt="Comprobante" className="w-16 h-12 object-cover border rounded" />
                            <div className="flex items-center gap-2 mt-2">
                              <Button size="sm" onClick={() => downloadComprobante(viewPago)} disabled={downloadingIds.includes(viewPago.id)} title="Descargar comprobante">
                                <Download className="w-4 h-4" />
                              </Button>
                              <Button size="sm" onClick={() => copyToClipboard(src)} title="Copiar enlace">
                                <Copy className="w-4 h-4" />
                              </Button>
                                  {isSafeUrl(src) ? (
                                    <a href={src} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                                      Abrir
                                    </a>
                                  ) : (
                                    <span className="text-sm text-gray-400">Enlace inválido</span>
                                  )}
                            </div>
                          </div>
                        );
                      })()
                    ) : (
                      <div className="text-sm text-gray-400">—</div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-gray-500">Comentarios</label>
                  <div className="text-sm whitespace-pre-wrap">{viewPago.notas ?? '-'}</div>
                </div>

                <div className="flex justify-end">
                  <Button variant="ghost" onClick={() => { setViewModalOpen(false); setViewPago(null); setViewContratoId(null); }}>
                    Cerrar
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <h1 className="text-2xl font-bold mb-6 text-primary">
        Pagos por Contrato
      </h1>
      {/* Empty state when no contracts with payments */}
      {data.length === 0 && (
        <div className="bg-white rounded-xl shadow-md border border-gray-200 ring-1 ring-gray-100 p-6">
          <p className="text-sm text-gray-400 text-center">No hay pagos registrados.</p>
        </div>
      )}
      <div className="space-y-3">
        {data.map((contrato) => {
          const isOpen = openAccordion === String(contrato.contrato_id);
          const contratoId = contrato.contrato_id;

          // tipos aplicables a este contrato (si tipos tienen contrato_id nullable)
          // Priorizar los tipos esperados: alquiler, mantenimiento, luz
          const expectedOrder = ["alquiler", "mantenimiento", "luz"];
          const availableForContrato = tipos.filter(
            (t) => !t.contrato_id || t.contrato_id === contratoId
          );

          const tiposForContrato = [
            // tomar en el orden esperado si existen
            ...expectedOrder
              .map((name) =>
                availableForContrato.find((t) => t.nombre.toLowerCase() === name)
              )
              .filter(Boolean) as TipoPago[],
            // luego agregar el resto que no estén en la lista esperada
            ...availableForContrato.filter(
              (t) => !expectedOrder.includes(t.nombre.toLowerCase())
            ),
          ];

          const activeTipo = activeTipoTab[contratoId] ?? (tiposForContrato[0]?.id ?? "all");

          // Filtrar pagos por tipo seleccionado
          const pagosFiltrados = contrato.pagos.filter((p) =>
            activeTipo === "all"
              ? true
              : (p.tipo_pago_id ?? p.tipo_pago?.id) === activeTipo
          );

          return (
            <div
              key={contrato.contrato_id}
              className="border rounded-lg overflow-hidden shadow-sm bg-white"
            >
              {/* 🔹 Cabecera del acordeón */}
              <button
                onClick={() =>
                  setOpenAccordion(
                    isOpen ? undefined : String(contrato.contrato_id)
                  )
                }
                className={`w-full text-left px-4 py-3 font-semibold flex justify-between items-center transition-colors ${
                  isOpen
                    ? "bg-white text-primary"
                    : "bg-gray-50 hover:bg-gray-100"
                }`}
              >
                <span>
                  Contrato #{generateContratoCode(contrato.contrato_id)} — {contrato.inquilino} (
                  {contrato.departamento})
                </span>
                <motion.span
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  className="text-gray-500"
                >
                  ▼
                </motion.span>
              </button>

              {/* 🔹 Contenido animado */}
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="p-4">
                      {/* 🔹 Formulario para nuevo pago */}
                      <div className="sticky top-0 z-20 bg-white border-b p-3 flex items-center justify-between gap-3 rounded-t-md shadow-md">
                        {/* Tabs a la izquierda */}
                        <div className="flex-1 min-w-0">
                          <div
                            role="tablist"
                            aria-label={`Tipos de pago contrato ${contratoId}`}
                            className="flex gap-2 items-center overflow-x-auto flex-nowrap pb-1 -mx-3 px-3"
                          >
                            {/* Nota: 'Todos' eliminado; mostramos sólo tabs por tipo */}

                            {tiposForContrato.map((t) => {
                              const count = contrato.pagos.filter(
                                (p) => (p.tipo_pago_id ?? p.tipo_pago?.id) === t.id
                              ).length;
                              const active = activeTipo === t.id;

                              // seleccionar icono según nombre
                              const icon = (() => {
                                const name = t.nombre.toLowerCase();
                                if (name.includes("alquiler") || name.includes("renta")) return Home;
                                if (name.includes("mantenimiento") || name.includes("manto") || name.includes("mant")) return Wrench;
                                if (name.includes("luz") || name.includes("electric")) return Zap;
                                return Home;
                              })();

                              const Icon = icon as any;

                              return (
                                <button
                                  key={t.id}
                                  role="tab"
                                  aria-selected={active}
                                  onClick={() =>
                                    setActiveTipoTab((prev) => ({ ...prev, [contratoId]: t.id }))
                                  }
                                  className={cn(
                                    "flex items-center gap-2 min-w-[96px] px-3 py-1 rounded-full text-sm transition-shadow duration-150",
                                    active ? "bg-white text-primary shadow" : "bg-white text-gray-700 border"
                                  )}
                                >
                                  <Icon className={cn("w-4 h-4", active ? "text-primary" : "text-gray-400")} />
                                  <span className="capitalize">{t.nombre}</span>
                                  <span className="inline-flex items-center justify-center bg-gray-100 text-gray-700 text-xs rounded-full px-2 py-0.5">
                                    {count}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Botón a la derecha, alineado con las tabs */}
                        <div className="flex-shrink-0">
                          {writeEnabled && (() => {
                            const isContratoFinalizado = contrato.estado_contrato?.nombre?.toLowerCase() === "finalizado";
                            return (
                              <div title={isContratoFinalizado ? "No se pueden agregar pagos a contratos finalizados" : ""}>
                                <Button
                                  onClick={() => openModalForContrato(contratoId)}
                                  disabled={isContratoFinalizado}
                                  className={isContratoFinalizado ? "opacity-50 cursor-not-allowed" : "bg-primary text-white px-3 py-1 rounded-md shadow-sm hover:shadow-md transition hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/25"}
                                >
                                  ➕
                                </Button>
                              </div>
                            );
                          })()}
                        </div>
                      </div>

                      {/* 🔹 Tabla de pagos */}
                     <div className="overflow-x-auto max-h-[400px] overflow-y-auto border rounded-b-md relative mt-3">
                        <table className="w-full text-sm text-left border-collapse">
                          <thead className="bg-gray-100 sticky top-0 z-10 shadow-sm">
                            <tr>
                              <th className="p-2 border-b">Periodo</th>
                              <th className="p-2 border-b">Fecha de Pago</th>
                              <th className="p-2 border-b">Monto</th>
                                  {/* Tipo eliminado: se muestra vía tabs */}
                              <th className="p-2 border-b">Estado</th>
                              <th className="p-2 border-b">Comprobantes</th>
                              <th className="p-2 border-b">Acciones</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pagosFiltrados.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="p-6 text-center text-sm text-gray-400">
                                  No hay pagos registrados para este filtro.
                                </td>
                              </tr>
                            ) : (
                              pagosFiltrados.map((p) => {
                              // table is now read-only; edits happen via modal

                              return (
                                <tr
                                  key={p.id}
                                  className="border-t hover:bg-gray-50"
                                >
                                  <td className="p-2">
                                    <span className="text-sm">{formatPeriodoShort(p.periodo)}</span>
                                  </td>

                                  <td className="p-2">
                                    <span className="text-sm">{formatDateDisplay(p.fecha_pago)}</span>
                                  </td>

                                  <td className="p-2">
                                    <span className="text-sm">{formatCurrencySol(p.monto_pagado ?? p.monto_esperado)}</span>
                                  </td>
                                  {/* Tipo editable */}
                                  {/* Tipo eliminado: se muestra en las tabs */}
                                  {/* 🔹 Estado editable */}
                                  <td className="p-2">
                                    <span className={cn("text-sm inline-block px-2 py-0.5 rounded-md border", getEstadoColor(p.estado?.nombre || "") )}>
                                      {p.estado?.nombre || "-"}
                                    </span>
                                  </td>

                                  <td className="p-2">
                                    <div className="flex items-center gap-2">
                                      { (p.recibo_url || p.recibo_pago) ? (
                                        <Button
                                          size="sm"
                                          onClick={() => downloadRecibo(p)}
                                          title="Descargar recibo"
                                          aria-label="Descargar recibo"
                                          disabled={downloadingReciboIds.includes(p.id)}
                                          className="inline-flex items-center bg-indigo-50 text-indigo-700"
                                        >
                                          <FileText className="w-4 h-4" />
                                        </Button>
                                      ) : (
                                        <span title="Sin recibo" className="inline-block">
                                          <Button size="sm" disabled aria-label="Sin recibo" className="inline-flex text-indigo-200 bg-indigo-50/20" tabIndex={-1}>
                                            <FileText className="w-4 h-4 text-indigo-400" />
                                          </Button>
                                        </span>
                                      )}

                                      { (p.comprobante_url || p.comprobante_pago) ? (
                                        <Button
                                          size="sm"
                                          onClick={() => downloadComprobante(p)}
                                          title="Descargar comprobante"
                                          aria-label="Descargar comprobante"
                                          disabled={downloadingIds.includes(p.id)}
                                          className="inline-flex items-center"
                                        >
                                          <Download className="w-4 h-4" />
                                        </Button>
                                      ) : (
                                        <span title="Sin comprobante" className="inline-block">
                                          <Button size="sm" disabled aria-label="Sin comprobante" className="inline-flex text-gray-300 bg-gray-50/40" tabIndex={-1}>
                                            <Download className="w-4 h-4 text-gray-400" />
                                          </Button>
                                        </span>
                                      )}
                                    </div>
                                  </td>

                                  <td className="p-2 space-x-2 flex items-center">
                                      {/* View-only button (eye) */}
                                      <Button
                                        size="sm"
                                        onClick={() => {
                                          setViewPago(p);
                                          setViewContratoId(contrato.contrato_id);
                                          setViewModalOpen(true);
                                        }}
                                        title="Ver detalles"
                                        aria-label="Ver detalles"
                                        className="inline-flex items-center mr-1"
                                      >
                                        <Eye className="w-4 h-4" />
                                      </Button>

                                      {writeEnabled && (
                                        <>
                                          <Button
                                            size="sm"
                                            onClick={() => openEditModal(p, contrato.contrato_id)}
                                            className="opacity-100"
                                            title="Editar pago"
                                            aria-label="Editar pago"
                                          >
                                            ✏️
                                          </Button>

                                          <Button
                                            size="sm"
                                            variant="destructive"
                                            className="shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-red-200"
                                            onClick={() =>
                                              handleEliminarPago(
                                                p.id,
                                                contrato.contrato_id
                                              )
                                            }
                                            title="Eliminar pago"
                                            aria-label="Eliminar pago"
                                          >
                                            🗑️
                                          </Button>
                                        </>
                                      )}
                                  </td>
                                </tr>
                              );
                            })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
        {/* Modal para agregar nuevo pago (único, fuera del map) */}
        {modalOpen && modalContratoId !== null && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
          >
            <div className="absolute inset-0 bg-black/40" />

              <div ref={modalRef} className="relative bg-white rounded-lg shadow-lg w-full max-w-lg p-6 z-10 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">{modalEditingPagoId ? 'Actualizar pago' : 'Agregar pago'}</h3>
                <button
                  onClick={closeModal}
                  aria-label="Cerrar modal"
                  className="text-gray-500 hover:text-gray-700"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

                <div className="grid grid-cols-1 gap-4">
                  {/* Section: Payment details */}
                  <div className="space-y-2 p-3 border rounded-md bg-white shadow-sm">
                    <h4 className="text-sm font-semibold">Detalle del pago</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <Select
                        value={modalForm.tipo_pago_id ? String(modalForm.tipo_pago_id) : ""}
                        onValueChange={(value) => {
                          const tipoId = value ? parseInt(value) : undefined;
                          setModalForm((prev) => ({ ...prev, tipo_pago_id: tipoId }));
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Tipo *" />
                        </SelectTrigger>
                        <SelectContent>
                          {modalTipos.map((tipo) => (
                            <SelectItem key={tipo.id} value={String(tipo.id)}>
                              {tipo.nombre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Select
                        value={modalForm.estado_id ? String(modalForm.estado_id) : ""}
                        onValueChange={(value) => setModalForm((prev) => ({ ...prev, estado_id: value ? parseInt(value) : undefined }))}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Estado" />
                        </SelectTrigger>
                        <SelectContent>
                          {estados.map((estado) => (
                            <SelectItem key={estado.id} value={String(estado.id)}>
                              {estado.nombre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Input
                        type="number"
                        value={modalForm.monto_pagado ?? ""}
                        onChange={(e) => setModalForm((prev) => ({ ...prev, monto_pagado: parseFloat(e.target.value) }))}
                        placeholder="Monto pagado *"
                      />
                    </div>
                  </div>

                  {/* Section: Dates */}
                  <div className="space-y-2 p-3 border rounded-md bg-white shadow-sm">
                    <h4 className="text-sm font-semibold">Fechas</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="grid grid-cols-1 gap-3">
                        <DatePicker
                          selected={parseISOToLocalDate(modalForm.periodo as string)}
                          onChange={(date) => {
                            if (!date) return;
                            const localDate = new Date(date.getFullYear(), date.getMonth(), 1);
                            setModalForm((prev) => ({ ...prev, periodo: formatDateToISO(localDate) }));
                          }}
                          dateFormat="MMMM yyyy"
                          showMonthYearPicker
                          locale={es}
                          placeholderText="Periodo"
                          className="border rounded-md px-2 py-1 w-full"
                        />
                      </div>

                      <DatePicker
                        selected={parseISOToLocalDate(modalForm.fecha_pago as string)}
                        onChange={(date) => {
                          if (!date) return;
                          // Guardar fecha de pago en formato YYYY-MM-DD
                          setModalForm((prev) => ({ ...prev, fecha_pago: formatDateToISO(new Date(date.getFullYear(), date.getMonth(), date.getDate())) }));
                        }}
                        dateFormat="dd/MM/yyyy"
                        locale={es}
                        placeholderText="Fecha de pago"
                        // Render popper inline (no portal/fixed). Use a dedicated popper class with lower z-index
                        popperClassName="fecha-datepicker-popper"
                        // Use the shared Input component as the visible control so style matches other fields
                        customInput={<Input placeholder="Fecha de pago" readOnly className="relative z-40" />}
                      />
                    </div>
                  </div>

                  {/* Section: Attachments */}
                  <div className="space-y-2 p-3 border rounded-md bg-white shadow-sm">
                    <h4 className="text-sm font-semibold">Adjuntos</h4>
                    <div className="grid grid-cols-1 gap-4 mt-2">
                      {/* Recibo card (now first) */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Recibo</label>
                        <div className="border-2 border-dashed rounded-lg p-3 hover:border-primary transition-colors bg-white shadow-sm border-gray-100">
                          <input
                            id="recibo-input"
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (!f) {
                                try {
                                  if (modalForm.recibo_preview) URL.revokeObjectURL(modalForm.recibo_preview);
                                } catch {}
                                setModalForm((prev) => ({ ...prev, recibo_file: undefined, recibo_preview: undefined }));
                                return;
                              }

                              // Validate type and size (images only)
                              if (!f.type.startsWith('image/')) {
                                setModalForm((prev) => ({ ...prev, recibo_error: 'Solo se permiten imágenes para el recibo' }));
                                const inp = document.getElementById('recibo-input') as HTMLInputElement | null;
                                if (inp) inp.value = '';
                                return;
                              }
                              if (f.size > MAX_FILE_SIZE) {
                                setModalForm((prev) => ({ ...prev, recibo_error: 'El recibo supera el tamaño máximo de 5 MB' }));
                                const inp = document.getElementById('recibo-input') as HTMLInputElement | null;
                                if (inp) inp.value = '';
                                return;
                              }

                              const preview = URL.createObjectURL(f);
                              setModalForm((prev) => ({ ...prev, recibo_file: f, recibo_preview: preview, recibo_error: undefined }));
                            }}
                            className="hidden"
                          />

                          <div className="flex items-center gap-3">
                            <label htmlFor="recibo-input" className="cursor-pointer flex items-center gap-3 flex-1">
                              <div className="w-16 h-12 flex-shrink-0">
                                {(() => {
                                  const file = modalForm.recibo_file as File | undefined;
                                  const url = modalForm.recibo_preview || modalForm.recibo_url;
                                  const isImage = file ? file.type.startsWith('image/') : /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(String(url || ''));
                                  const isPdf = file ? file.type === 'application/pdf' : /\.pdf$/i.test(String(url || ''));

                                  if (isImage) {
                                    return <img src={String(url)} alt="Recibo" className="w-16 h-12 object-cover rounded" />;
                                  }

                                  if (isPdf) {
                                    return (
                                      <div className="w-16 h-12 flex items-center justify-center bg-gray-50 rounded">
                                        <FileText className="w-5 h-5 text-indigo-600" />
                                      </div>
                                    );
                                  }

                                  return (
                                    <div className="w-16 h-12 flex items-center justify-center bg-gray-50 rounded">
                                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V7M16 3h-1a2 2 0 00-2 2v2M8 3h8v4H8V3z"></path></svg>
                                    </div>
                                  );
                                })()}
                              </div>

                              <div className="ml-2 flex-1">
                                <div className="text-sm font-medium">{modalForm.recibo_file ? `${modalForm.recibo_file.name} · ${formatFileSize(modalForm.recibo_file.size)}` : getFileNameFromUrl(modalForm.recibo_url) || 'Subir recibo'}</div>
                                <div className="text-xs text-gray-500">Solo imágenes · máximo 5MB</div>
                                {modalForm.recibo_error ? <div className="text-xs text-red-600 mt-1">{modalForm.recibo_error}</div> : null}
                              </div>
                            </label>

                            <div className="flex items-center gap-2">
                              {modalForm.recibo_preview ? (
                                <>
                                  {isSafeUrl(modalForm.recibo_preview) ? (
                                    <a href={modalForm.recibo_preview} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">Abrir</a>
                                  ) : (
                                    <span className="text-sm text-gray-400">Enlace inválido</span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      try { URL.revokeObjectURL(modalForm.recibo_preview as string); } catch {}
                                      setModalForm((prev) => ({ ...prev, recibo_file: undefined, recibo_preview: undefined, recibo_error: undefined }));
                                      const inp = document.getElementById('recibo-input') as HTMLInputElement | null;
                                      if (inp) inp.value = '';
                                    }}
                                    className="text-sm text-red-600 hover:underline"
                                    title="Remover recibo"
                                  >
                                    Remover
                                  </button>
                                </>
                              ) : (
                                <label htmlFor="recibo-input" className="text-sm text-primary hover:underline cursor-pointer">Seleccionar</label>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Comprobante card (now second) */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Comprobante</label>
                        <div className="border-2 border-dashed rounded-lg p-3 hover:border-primary transition-colors bg-white shadow-sm border-gray-100">
                          <input
                            id="comprobante-input"
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (!f) {
                                try {
                                  if (modalForm.comprobante_preview) URL.revokeObjectURL(modalForm.comprobante_preview);
                                } catch {}
                                setModalForm((prev) => ({ ...prev, comprobante_file: undefined, comprobante_preview: undefined }));
                                return;
                              }

                              // Validate type and size (images only)
                              if (!f.type.startsWith("image/")) {
                                setModalForm((prev) => ({ ...prev, comprobante_error: "Solo se permiten imágenes para el comprobante" }));
                                const inp = document.getElementById('comprobante-input') as HTMLInputElement | null;
                                if (inp) inp.value = '';
                                return;
                              }
                              if (f.size > MAX_FILE_SIZE) {
                                setModalForm((prev) => ({ ...prev, comprobante_error: "El comprobante supera el tamaño máximo de 5 MB" }));
                                const inp = document.getElementById('comprobante-input') as HTMLInputElement | null;
                                if (inp) inp.value = '';
                                return;
                              }

                              const preview = URL.createObjectURL(f);
                              setModalForm((prev) => ({ ...prev, comprobante_file: f, comprobante_preview: preview, comprobante_error: undefined }));
                            }}
                            className="hidden"
                          />

                          <label htmlFor="comprobante-input" className="cursor-pointer flex items-center gap-3">
                            {modalForm.comprobante_preview || modalForm.comprobante_url ? (
                              <img src={modalForm.comprobante_preview || modalForm.comprobante_url} alt="Comprobante" className="w-16 h-12 object-cover rounded" />
                            ) : (
                              <div className="w-16 h-12 flex items-center justify-center bg-gray-50 rounded">
                                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V7M16 3h-1a2 2 0 00-2 2v2M8 3h8v4H8V3z"></path></svg>
                              </div>
                            )}

                            <div className="flex-1">
                              <div className="text-sm font-medium">{(() => {
                                  if (modalForm.comprobante_file) return `${modalForm.comprobante_file.name} · ${formatFileSize(modalForm.comprobante_file.size)}`;
                                  return getFileNameFromUrl(modalForm.comprobante_url) || 'Subir comprobante';
                                })()}</div>
                              <div className="text-xs text-gray-500">Solo imágenes · máximo 5MB</div>
                              {modalForm.comprobante_error ? <div className="text-xs text-red-600 mt-1">{modalForm.comprobante_error}</div> : null}
                            </div>

                            <div className="flex items-center gap-2">
                              {modalForm.comprobante_preview ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    try { URL.revokeObjectURL(modalForm.comprobante_preview as string); } catch {}
                                    setModalForm((prev) => ({ ...prev, comprobante_file: undefined, comprobante_preview: undefined, comprobante_error: undefined }));
                                    const inp = document.getElementById('comprobante-input') as HTMLInputElement | null;
                                    if (inp) inp.value = '';
                                  }}
                                  className="text-sm text-red-600 hover:underline"
                                  title="Remover comprobante"
                                >
                                  Remover
                                </button>
                              ) : (
                                <label htmlFor="comprobante-input" className="text-sm text-primary hover:underline cursor-pointer">Seleccionar</label>
                              )}
                            </div>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section: Comments & Actions */}
                  <div className="space-y-2">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Comentarios</label>
                      <textarea
                        value={modalForm.notas ?? ""}
                        onChange={(e) => {
                          const v = (e.target.value || "").slice(0, 200);
                          setModalForm((prev) => ({ ...prev, notas: v }));
                        }}
                        rows={3}
                        placeholder="Agregar comentarios adicionales..."
                        className="mt-1 w-full border rounded-md px-2 py-1 text-sm"
                        aria-label="Comentarios adicionales"
                      />
                      <div className={cn("text-xs mt-1", (modalForm.notas?.length ?? 0) >= 200 ? "text-red-600" : "text-gray-500")}>{(modalForm.notas?.length ?? 0)}/200 caracteres</div>
                    </div>

                    <div className="flex justify-end gap-2 mt-2">
                      <Button variant="ghost" onClick={closeModal} className="bg-white border px-4 py-2 rounded-md text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/20">
                        Cancelar
                      </Button>
                      {modalForm.comprobante_error || modalForm.recibo_error ? (
                        <span title={modalForm.comprobante_error ?? modalForm.recibo_error}>
                          <Button className="bg-primary text-white px-4 py-2 rounded-md shadow-sm transition hover:shadow-md hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/30" disabled>
                            {modalEditingPagoId ? "Guardar cambios" : "Guardar"}
                          </Button>
                        </span>
                      ) : (
                        <Button
                          onClick={() => {
                            if (modalContratoId) {
                              if (modalEditingPagoId) {
                                // save edits
                                handleSaveModal(modalEditingPagoId, modalContratoId, modalForm);
                              } else {
                                handleAgregarPago(modalContratoId, modalForm);
                              }
                            }
                          }}
                          className="bg-primary text-white px-4 py-2 rounded-md shadow-sm transition hover:shadow-md hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/30"
                          disabled={!writeEnabled}
                        >
                          {modalEditingPagoId ? "Guardar cambios" : "Guardar"}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
