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
import { cn } from "../lib/utils"; // utilidad de shadcn para combinar clases
import { XCircle, Home, Wrench, Zap, Download, Eye, Copy } from "lucide-react";
import DatePicker from "react-datepicker";
import { es } from "date-fns/locale";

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
  estados_pago?: { id: number; nombre: string }; //out
  notas?: string;
  tipo_pago_id?: number;
  tipos_pago?: { id: number; nombre: string };
  comprobante_pago?: string; // ruta relativa guardada en BD
  comprobante_url?: string; // campo de salida para preview
}

interface ContratoPagos {
  contrato_id: number;
  inquilino: string;
  departamento: string;
  pagos: Pago[];
}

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

  const API_URL = "http://localhost:4000";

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

  const getFileNameFromContentDisposition = (cd?: string | null) => {
    if (!cd) return null;
    // ejemplos: attachment; filename="foo.jpg" OR filename*=UTF-8''foo.jpg
    const fileNameStar = cd.match(/filename\*=UTF-8''([^;\n\r]*)/i);
    if (fileNameStar && fileNameStar[1]) return decodeURIComponent(fileNameStar[1]);
    const fileName = cd.match(/filename="?([^";]+)"?/i);
    if (fileName && fileName[1]) return fileName[1];
    return null;
  };

  const downloadComprobante = async (p: Pago) => {
    const url = ensureAbsoluteUrl(p.comprobante_url) ?? (p.comprobante_pago ? `${API_URL}/${p.comprobante_pago}` : null);
    if (!url) {
      alert('No hay comprobante disponible para descargar');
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
      alert('Error al descargar comprobante: ' + (err.message || 'desconocido'));
    } finally {
      setDownloadingIds((s) => s.filter((id) => id !== p.id));
    }
  };

  // Guardar edición desde modal
  const handleSaveModal = async (
    pagoId: number,
    contratoId: number,
    form: Partial<Pago> & { comprobante_file?: File; comprobante_preview?: string }
  ) => {
    // construir payload similar a handleGuardarEdicion
    const contrato = data.find((c) => c.contrato_id === contratoId);
    const pagoOriginal = contrato?.pagos.find((p) => p.id === pagoId);
    if (!pagoOriginal) {
      alert("Pago original no encontrado");
      return;
    }

    const payload: any = {
      periodo: form.periodo ?? pagoOriginal.periodo,
      fecha_pago: form.fecha_pago ?? pagoOriginal.fecha_pago ?? null,
      monto_esperado: form.monto_esperado ?? pagoOriginal.monto_esperado,
      monto_pagado: form.monto_pagado ?? pagoOriginal.monto_pagado ?? 0,
      metodo: form.metodo ?? pagoOriginal.metodo,
      estado_id: form.estado_id ?? pagoOriginal.estado_id ?? pagoOriginal.estados_pago?.id ?? 1,
      notas: form.notas ?? pagoOriginal.notas ?? "",
      tipo_pago_id: form.tipo_pago_id ?? pagoOriginal.tipo_pago_id ?? pagoOriginal.tipos_pago?.id ?? null,
    };

    // normalizar tipos
    if (payload.monto_esperado !== undefined) payload.monto_esperado = Number(payload.monto_esperado);
    if (payload.monto_pagado !== undefined) payload.monto_pagado = Number(payload.monto_pagado);
    if (payload.estado_id !== undefined) payload.estado_id = Number(payload.estado_id);
    if (payload.tipo_pago_id !== undefined) payload.tipo_pago_id = payload.tipo_pago_id === null ? null : Number(payload.tipo_pago_id);

    try {
      let res: Response;
      if (form.comprobante_file) {
        const fd = new FormData();
        Object.keys(payload).forEach((k) => {
          const v = (payload as any)[k];
          if (v !== undefined && v !== null) fd.append(k, String(v));
        });
        fd.append("comprobante", form.comprobante_file);

        res = await fetch(`${API_URL}/api/pagos/${pagoId}`, { method: "PUT", body: fd });
      } else {
        res = await fetch(`${API_URL}/api/pagos/${pagoId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Error al actualizar pago: ${res.status} ${text}`);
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
                        estados_pago: estadoActualizado ? { id: estadoActualizado.id, nombre: estadoActualizado.nombre } : p.estados_pago,
                        tipo_pago_id: actualizado.tipo_pago_id,
                        tipos_pago: tipoActualizado ? { id: tipoActualizado.id, nombre: tipoActualizado.nombre } : p.tipos_pago,
                        comprobante_pago: (actualizado as any).comprobante_pago,
                        comprobante_url: ensureAbsoluteUrl((actualizado as any).comprobante_url) ?? ((actualizado as any).comprobante_pago ? `${API_URL}/${(actualizado as any).comprobante_pago}` : undefined),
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

      setModalOpen(false);
      setModalContratoId(null);
      setModalForm({});
      setModalEditingPagoId(null);
    } catch (err: any) {
      console.error("Error en handleSaveModal:", err);
      alert("Error al guardar cambios: " + (err.message || "desconocido"));
    }
  };

  // Modal para nuevo pago
  const [modalOpen, setModalOpen] = useState(false);
  const [modalContratoId, setModalContratoId] = useState<number | null>(null);
  const [modalTipos, setModalTipos] = useState<TipoPago[]>([]);
  const [modalForm, setModalForm] = useState<
    Partial<Pago> & { comprobante_file?: File; comprobante_preview?: string }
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

    // Si viene un timestamp con hora (ej: 2025-11-01T00:00:00.000Z), quedarnos solo con la parte fecha
    if (iso.includes("T")) iso = iso.split("T")[0];

    // Si es timestamp numérico (ms desde epoch)
    if (/^\d+$/.test(iso)) {
      const ts = Number(iso);
      if (!Number.isNaN(ts)) return new Date(ts);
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

  // Formatea periodo como "Mon. YYYY" (tres letras del mes en CamelCase + punto), e.g. "Feb. 2025"
  const formatPeriodoShort = (raw?: string | null) => {
    if (!raw) return "-";
    const d = parseISOToLocalDate(raw);
    if (!d) return String(raw).slice(0, 7) || "-";
    // Obtener abreviatura de mes en inglés (p. ej. "Feb") y normalizar a CamelCase
    const short = new Intl.DateTimeFormat('en', { month: 'short' }).format(d);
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

  // 🔹 Cargar pagos agrupados
  useEffect(() => {
    fetch(`${API_URL}/api/pagos/agrupados`)
      .then((res) => res.json())
      .then((raw: ContratoPagos[]) => {
        // Normalizar comprobante_url en los datos iniciales para evitar que
        // rutas relativas se resuelvan contra el host del frontend.
        const normalized = (raw || []).map((c) => ({
          ...c,
          pagos: (c.pagos || []).map((p) => ({
            ...p,
            comprobante_url: ensureAbsoluteUrl(p.comprobante_url) ?? (p.comprobante_pago ? `${API_URL}/${p.comprobante_pago}` : undefined),
          })),
        }));
        setData(normalized);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // 🔹 Cargar estados de pago
  useEffect(() => {
    fetch(`${API_URL}/api/estadosPago`)
      .then((res) => res.json())
      .then(setEstados)
      .catch(console.error);
  }, []);

   // 🔹 Cargar tipos de pago (puede filtrar por contrato en backend; aquí traemos todos)
  useEffect(() => {
    fetch(`${API_URL}/api/tiposPago`)
      .then((res) => res.json())
      .then((list: TipoPago[]) => setTipos(list || []))
      .catch(console.error);
  }, []);

  // 🔹 Agregar nuevo pago
  const handleAgregarPago = async (contratoId: number, form?: Partial<Pago>) => {
    const pago = (form as any) ?? nuevoPago[contratoId];
    // establecer un monto esperado por defecto si no viene
    pago.monto_esperado = pago.monto_esperado ?? 1000;

    if (!pago?.periodo || pago.monto_pagado === undefined || !pago?.fecha_pago) {
      alert("Completa al menos periodo, monto o fecha de pago");
      return;
    }

    try {
      let res: Response;
      if (pago.comprobante_file) {
        // si hay un archivo, enviamos multipart/form-data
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
        // nombre sugerido del campo: 'comprobante' — ajustar si el backend espera otro nombre
        fd.append("comprobante", pago.comprobante_file);

        res = await fetch(`${API_URL}/api/pagos`, {
          method: "POST",
          body: fd,
        });
      } else {
        res = await fetch(`${API_URL}/api/pagos`, {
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

  if (!res.ok) throw new Error("Error al agregar pago");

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
                    estados_pago: estadoCreado
                      ? { id: estadoCreado.id, nombre: estadoCreado.nombre }
                      : { id: 1, nombre: "Pendiente" },
                    tipos_pago: tipoCreado
                      ? { id: tipoCreado.id, nombre: tipoCreado.nombre }
                      : undefined,
                      comprobante_pago: pagoCreado.comprobante_pago,
                      comprobante_url: ensureAbsoluteUrl(pagoCreado.comprobante_url) ?? (pagoCreado.comprobante_pago ? `${API_URL}/${pagoCreado.comprobante_pago}` : undefined),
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
  setModalOpen(false);
  setModalContratoId(null);
  setModalForm({});
  showToast("Pago agregado correctamente", "success");
    } catch (error: any) {
      console.error("Error en handleAgregarPago:", error);
      alert("Error al agregar el pago: " + (error.message || "desconocido"));
    }
  };

  const openModalForContrato = (contratoId: number) => {
    const availableForContrato = tipos.filter(
      (t) => !t.contrato_id || t.contrato_id === contratoId
    );
    setModalTipos(availableForContrato);
    setModalForm(nuevoPago[contratoId] ?? {});
    setModalContratoId(contratoId);
    setModalEditingPagoId(null);
    setModalOpen(true);
  };

  const openEditModal = (p: Pago, contratoId: number) => {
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
      estado_id: p.estado_id ?? p.estados_pago?.id,
      notas: p.notas,
      tipo_pago_id: p.tipo_pago_id ?? p.tipos_pago?.id,
      // When editing, prefer the server-provided preview URL so existing comprobantes are visible
      comprobante_preview: undefined,
      comprobante_url: ensureAbsoluteUrl(p.comprobante_url) ?? (p.comprobante_pago ? `${API_URL}/${p.comprobante_pago}` : undefined),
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
    setModalOpen(false);
    setModalContratoId(null);
    setModalForm({});
  };

  // Inline edit handler removed — editing is now handled via the modal (handleSaveModal)

  // 🔹 Eliminar pago
  const handleEliminarPago = async (pagoId: number, contratoId: number) => {
    if (!confirm("¿Seguro que deseas eliminar este pago?")) return;
    const res = await fetch(`${API_URL}/api/pagos/${pagoId}`, {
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
      alert("Error al eliminar pago");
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

  if (loading)
    return <p className="text-center mt-10 text-gray-500">Cargando pagos...</p>;

  return (
    <div className="max-w-6xl mx-auto mt-10">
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
            <div className="relative bg-white rounded-lg shadow-lg w-full max-w-lg p-6 z-10">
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
                  <label className="block text-xs text-gray-500">Monto esperado</label>
                  <div className="text-sm">{formatCurrencySol(viewPago.monto_esperado)}</div>
                </div>

                <div>
                  <label className="block text-xs text-gray-500">Monto pagado</label>
                  <div className="text-sm">{viewPago.monto_pagado !== undefined && viewPago.monto_pagado !== null ? formatCurrencySol(viewPago.monto_pagado) : '-'}</div>
                </div>

                <div>
                  <label className="block text-xs text-gray-500">Estado</label>
                  <div className="text-sm">{viewPago.estados_pago?.nombre ?? '-'}</div>
                </div>

                <div>
                  <label className="block text-xs text-gray-500">Tipo</label>
                  <div className="text-sm">{viewPago.tipos_pago?.nombre ?? '-'}</div>
                </div>

                <div>
                  <label className="block text-xs text-gray-500">Método</label>
                  <div className="text-sm">{viewPago.metodo ?? '-'}</div>
                </div>

                <div>
                  <label className="block text-xs text-gray-500">Notas</label>
                  <div className="text-sm whitespace-pre-wrap">{viewPago.notas ?? '-'}</div>
                </div>

                <div>
                  <label className="block text-xs text-gray-500">Comprobante</label>
                  {viewPago.comprobante_url || viewPago.comprobante_pago ? (
                    (() => {
                      const src = ensureAbsoluteUrl(viewPago.comprobante_url) ?? (viewPago.comprobante_pago ? `${API_URL}/${viewPago.comprobante_pago}` : undefined);
                      return (
                        <div className="mt-2">
                          <img src={src} alt="Comprobante" className="w-40 h-24 object-cover border rounded" />
                          <div className="flex items-center gap-2 mt-2">
                            <Button size="sm" onClick={() => downloadComprobante(viewPago)} disabled={downloadingIds.includes(viewPago.id)} title="Descargar comprobante">
                              <Download className="w-4 h-4" />
                            </Button>
                            <Button size="sm" onClick={() => copyToClipboard(src)} title="Copiar enlace">
                              <Copy className="w-4 h-4" />
                            </Button>
                            <a href={src} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                              Abrir
                            </a>
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="text-sm text-gray-400">—</div>
                  )}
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
              : (p.tipo_pago_id ?? p.tipos_pago?.id) === activeTipo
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
                    ? "bg-primary/10 text-primary"
                    : "bg-gray-50 hover:bg-gray-100"
                }`}
              >
                <span>
                  Contrato #{contrato.contrato_id} — {contrato.inquilino} (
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
                                (p) => (p.tipo_pago_id ?? p.tipos_pago?.id) === t.id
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
                                    active ? "bg-primary/10 text-primary shadow" : "bg-white text-gray-700 border"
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
                          <Button
                            onClick={() => openModalForContrato(contratoId)}
                            className="bg-primary text-white"
                          >
                            ➕ 
                          </Button>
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
                              {/* Comprobante column removed; download icon moved to Acciones */}
                              <th className="p-2 border-b">Acciones</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pagosFiltrados.map((p) => {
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
                                    <span className={cn("text-sm inline-block px-2 py-0.5 rounded-md border", getEstadoColor(p.estados_pago?.nombre || "") )}>
                                      {p.estados_pago?.nombre || "-"}
                                    </span>
                                  </td>

                                  <td className="p-2 space-x-2 flex items-center">
                                    {/* Download icon button (tooltip via title) */}
                                    { (p.comprobante_url || p.comprobante_pago) ? (
                                      <Button
                                        size="sm"
                                        onClick={() => downloadComprobante(p)}
                                        title="Descargar comprobante"
                                        aria-label="Descargar comprobante"
                                        disabled={downloadingIds.includes(p.id)}
                                        className="inline-flex items-center mr-1"
                                      >
                                        <Download className="w-4 h-4" />
                                      </Button>
                                    ) : (
                                      <span className="text-sm text-gray-400 mr-2">—</span>
                                    )}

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

                                      <Button
                                        size="sm"
                                        onClick={() => openEditModal(p, contrato.contrato_id)}
                                        className="opacity-100"
                                      >
                                        ✏️
                                      </Button>

                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      onClick={() =>
                                        handleEliminarPago(
                                          p.id,
                                          contrato.contrato_id
                                        )
                                      }
                                    >
                                      🗑️
                                    </Button>
                                  </td>
                                </tr>
                              );
                            })}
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

              <div ref={modalRef} className="relative bg-white rounded-lg shadow-lg w-full max-w-lg p-6 z-10">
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

                <Input
                  type="date"
                  value={modalForm.fecha_pago || ""}
                  onChange={(e) => setModalForm((prev) => ({ ...prev, fecha_pago: e.target.value }))}
                  placeholder="Fecha de pago"
                />

                <Input
                  type="number"
                  value={modalForm.monto_pagado ?? ""}
                  onChange={(e) => setModalForm((prev) => ({ ...prev, monto_pagado: parseFloat(e.target.value) }))}
                  placeholder="Monto"
                />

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

                <Select
                  value={modalForm.tipo_pago_id ? String(modalForm.tipo_pago_id) : ""}
                  onValueChange={(value) => setModalForm((prev) => ({ ...prev, tipo_pago_id: value ? parseInt(value) : undefined }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Tipo de pago" />
                  </SelectTrigger>
                  <SelectContent>
                    {modalTipos.map((tipo) => (
                      <SelectItem key={tipo.id} value={String(tipo.id)}>
                        {tipo.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Comprobante (imagen) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Comprobante</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) {
                        setModalForm((prev) => ({ ...prev, comprobante_file: undefined, comprobante_preview: undefined }));
                        return;
                      }
                      const preview = URL.createObjectURL(f);
                      setModalForm((prev) => ({ ...prev, comprobante_file: f, comprobante_preview: preview }));
                    }}
                    className="mt-1"
                  />

                  {(modalForm.comprobante_preview || modalForm.comprobante_url) && (
                    <img
                      src={modalForm.comprobante_preview || modalForm.comprobante_url}
                      alt="Comprobante"
                      className="mt-2 w-36 h-20 object-cover border rounded"
                    />
                  )}
                </div>

                <div className="flex justify-end gap-2 mt-2">
                  <Button variant="ghost" onClick={closeModal} className="text-gray-600">
                    Cancelar
                  </Button>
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
                    className="bg-primary text-white"
                  >
                    {modalEditingPagoId ? "Guardar cambios" : "Guardar"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
