import { toZonedTime } from 'date-fns-tz';
import { API_BASE_URL } from "../config/env";
import toast from "react-hot-toast";

/**
 * Parse ISO date to local date, avoiding timezone shift
 * ISO: "2024-12-31T00:00:00Z" → Local: 2024-12-31 (no shift)
 */
export function parseISOToLocalDate(isoString?: string | null): string {
  if (!isoString) return "";

  try {
    const str = String(isoString).trim();
    // Extract only YYYY-MM-DD part
    const match = str.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return "";
    return match[0]; // Return YYYY-MM-DD
  } catch {
    return "";
  }
}

/**
 * Convert YYYY-MM-DD input to ISO date for API
 * Input: "2024-12-31" → API: "2024-12-31T00:00:00Z" or just "2024-12-31"
 */
export function formatDateToISO(dateStr?: string): string | null {
  if (!dateStr) return null;
  const str = String(dateStr).trim();
  if (!str) return null;
  // Assume already in YYYY-MM-DD, return as-is or add Z if needed
  return str.includes("T") ? str : `${str}`;
}

/**
 * Format date from ISO or DD/MM/YYYY to display format (DD/MM/YYYY)
 */
export function formatDateForDisplay(date?: string | null): string {
  if (!date) return "—";

  try {
    const str = String(date).trim();
    // Already formatted
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(str)) {
      return str;
    }

    // Parse ISO
    const d = new Date(str);
    if (isNaN(d.getTime())) return "—";

    return d.toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

/**
 * Convierte ruta relativa a URL absoluta si es necesario
 */
export function ensureAbsoluteUrl(u?: string | null | undefined): string | undefined {
  if (!u) return undefined;
  const s = String(u).trim();
  if (!s) return undefined;
  if (/^https?:\/\//i.test(s) || s.startsWith("//")) return s;
  return s.startsWith("/") ? `${API_BASE_URL}${s}` : `${API_BASE_URL}/${s}`;
}

/**
 * Extrae nombre de archivo desde header Content-Disposition
 * "attachment; filename=recibo.pdf" → "recibo.pdf"
 */
export function getFileNameFromContentDisposition(header?: string): string {
  if (!header) return "descarga";

  const match = header.match(/filename="?([^";\n]+)"?/);
  if (match && match[1]) {
    return decodeURIComponent(match[1]);
  }

  return "descarga";
}

/**
 * Descarga un archivo desde URL blob o archivo
 */
export async function downloadFile(url: string, fileName: string): Promise<void> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    // Extraer nombre del header Content-Disposition si existe
    const contentDisposition = response.headers.get("content-disposition");
    const finalName = contentDisposition
      ? getFileNameFromContentDisposition(contentDisposition)
      : fileName;

    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = finalName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
  } catch (e: any) {
    console.error("Error downloading file:", e);
    toast.error("Error al descargar archivo");
  }
}

/**
 * Copia texto al portapapeles
 */
export function copyToClipboard(text: string): void {
  navigator.clipboard.writeText(text).then(() => {
    toast.success("Copiado");
  }).catch(() => {
    toast.error("Error al copiar");
  });
}

/**
 * Valida si URL es segura (http/https)
 */
export function isSafeUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Genera clave única para archivo (para preview)
 * Útil para tracking de uploads
 */
export function generateFileKey(contratoId: number, fileType: "comprobante" | "recibo"): string {
  return `${contratoId}-${fileType}-${Date.now()}`;
}

/**
 * Normaliza nombre de archivo: remove special chars, spaces
 */
export function normalizeFileName(name: string): string {
  return name
    .replace(/[^\w\s.-]/g, "")
    .replace(/\s+/g, "-")
    .toLowerCase();
}

/**
 * Valida si archivo es imagen
 */
export function isValidImage(file: File): boolean {
  const validTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  return validTypes.includes(file.type);
}

/**
 * Valida tamaño de archivo
 */
export function isValidFileSize(file: File, maxSizeMB: number = 5): boolean {
  return file.size <= maxSizeMB * 1024 * 1024;
}

/**
 * Helper: Detecta si tipo_pago es "alquiler"
 */
export function isAlquiler(tipoNombre?: string): boolean {
  if (!tipoNombre) return false;
  const normalized = tipoNombre.toLowerCase();
  return normalized.includes("alquiler") || normalized.includes("renta");
}

/**
 * Formatea período con locale español, formato uniforme
 * Soporta múltiples formatos de entrada:
 *   - "2026-07-01T00:00:00.000Z" (ISO datetime)
 *   - "2026-07-01" (YYYY-MM-DD)
 *   - "2026-07" (YYYY-MM)
 *   - "01/07/2026" (DD/MM/YYYY)
 * Salida: "JUL. 2026"
 */
export function formatPeriodo(periodo?: string | null): string {
  if (!periodo) return "—";

  const str = String(periodo).trim();

  // ISO datetime format (2026-07-01T00:00:00.000Z)
  if (/^\d{4}-\d{2}-\d{2}T/.test(str)) {
    const utcDate = new Date(str);
    if (isNaN(utcDate.getTime())) return str;
    
    // Convertir UTC → Zona local Perú
    const localDate = toZonedTime(utcDate, 'America/Lima');
    const monthShort = new Intl.DateTimeFormat("es-PE", { month: "short" }).format(localDate).toUpperCase().replace(/\.$/, '');
    return `${monthShort}. ${localDate.getFullYear()}`;
  }

  // YYYY-MM-DD format (sin timestamp)
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [year, month, day] = str.split("-");
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    const monthShort = new Intl.DateTimeFormat("es-PE", { month: "short" }).format(date).toUpperCase().replace(/\.$/, '');
    return `${monthShort}. ${year}`;
  }

  // YYYY-MM format
  if (/^\d{4}-\d{2}$/.test(str)) {
    const [year, month] = str.split("-");
    const date = new Date(`${year}-${month}-01`);
    const monthShort = new Intl.DateTimeFormat("es-PE", { month: "short" }).format(date).toUpperCase().replace(/\.$/, '');
    return `${monthShort}. ${year}`;
  }

  // DD/MM/YYYY format
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(str)) {
    const [day, month, year] = str.split("/");
    const date = new Date(`${year}-${month}-${day}`);
    const monthShort = new Intl.DateTimeFormat("es-PE", { month: "short" }).format(date).toUpperCase().replace(/\.$/, '');
    return `${monthShort}. ${year}`;
  }

  return str;
}

/**
 * Calcula días vencidos desde una fecha
 */
export function getDaysOverdue(dateStr?: string | null): number {
  if (!dateStr) return 0;

  try {
    const date = new Date(String(dateStr));
    if (isNaN(date.getTime())) return 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    date.setHours(0, 0, 0, 0);

    const diffTime = today.getTime() - date.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    return Math.max(0, diffDays);
  } catch {
    return 0;
  }
}

/**
 * Determina estado de pago basado en fecha
 */
export function getPaymentStatus(
  fechaVencimiento?: string | null,
  pagado?: boolean
): "pagado" | "pendiente" | "vencido" {
  if (pagado) return "pagado";
  if (!fechaVencimiento) return "pendiente";

  const daysOverdue = getDaysOverdue(fechaVencimiento);
  return daysOverdue > 0 ? "vencido" : "pendiente";
}

/**
 * Convierte ISO string o YYYY-MM a objeto Date para DatePicker
 * "2024-12" → Date(2024, 11, 1)
 * "2024-12-31T00:00:00Z" → Date(2024, 11, 31)
 * "2024-12-31" → Date(2024, 11, 31)
 */
export function parseISOToDateObject(raw?: string | null): Date | null {
  if (!raw) return null;

  try {
    const iso = String(raw).trim();

    // ISO datetime format (2024-12-31T00:00:00.000Z)
    if (/^\d{4}-\d{2}-\d{2}T/.test(iso)) {
      const parts = iso.split("T")[0].split("-");
      const [y, m, d] = parts.map(Number);
      return new Date(y, m - 1, d);
    }

    // YYYY-MM format
    if (/^\d{4}-\d{2}$/.test(iso)) {
      const [y, m] = iso.split("-").map(Number);
      return new Date(y, m - 1, 1);
    }

    // YYYY-MM-DD format
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      const [y, m, d] = iso.split("-").map(Number);
      return new Date(y, m - 1, d);
    }

    // Fallback
    const fallback = new Date(iso);
    return isNaN(fallback.getTime()) ? null : fallback;
  } catch {
    return null;
  }
}

/**
 * Convierte Date object a YYYY-MM-DD string para API
 * Usado después de seleccionar fecha/mes en DatePicker
 */
export function formatDateObjectToISO(date: Date | null): string | null {
  if (!date || isNaN(date.getTime())) return null;

  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
}

/**
 * Formatea bytes a cadena legible
 * 1024 → "1 KB"
 * 1048576 → "1 MB"
 */
export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const v = bytes / Math.pow(1024, i);
  return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

/**
 * Extrae nombre de archivo desde URL
 * "https://api.com/uploads/2024/recibo_123.jpg" → "recibo_123.jpg"
 */
export function getFileNameFromUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parts = String(url).split("/").filter(Boolean);
    return parts[parts.length - 1] || null;
  } catch {
    return null;
  }
}
