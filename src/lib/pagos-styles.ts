import { toZonedTime } from 'date-fns-tz';
import { getActionButtonColor, getActionButtonHoverClass } from "./common-styles";

/**
 * Re-exports from common-styles.ts (shared utilities)
 */
export { getActionButtonColor, getActionButtonHoverClass };

/**
 * Obtiene clases Tailwind para badge de estado de pago
 * Estados: Pagado, Pendiente, Vencido, Cancelado, Parcial
 */
export function getEstadoPagoBadgeClass(estado?: string | null): string {
  if (!estado) return "bg-gray-50 text-gray-600";

  const lower = String(estado).toLowerCase().trim();

  if (lower.includes("pagado") || lower.includes("pago")) {
    return "bg-green-50 text-green-700";
  }
  if (lower.includes("pendiente") || lower.includes("debido")) {
    return "bg-yellow-50 text-yellow-700";
  }
  if (lower.includes("vencido")) {
    return "bg-red-50 text-red-600";
  }
  if (lower.includes("cancelado")) {
    return "bg-gray-50 text-gray-600";
  }
  if (lower.includes("parcial")) {
    return "bg-blue-50 text-blue-700";
  }

  return "bg-gray-50 text-gray-600";
}

/**
 * Obtiene label capitalizado para estado de pago
 */
export function getEstadoPagoLabel(estado?: string | null): string {
  if (!estado) return "—";
  return String(estado)
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Clases completas de badge (padding + border)
 */
export function getEstadoPagoBadgeClasses(estado?: string | null): string {
  const baseClasses = "px-2.5 py-1 rounded text-sm font-medium";
  const colorClasses = getEstadoPagoBadgeClass(estado);
  return `${baseClasses} ${colorClasses}`;
}

/**
 * Formatea moneda a formato PEN (Soles peruanos)
 * Ejemplo: 1234.56 → "S/ 1,234.56"
 */
export function formatCurrencySol(value: number | string | undefined): string {
  if (value === undefined || value === null) return "—";
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "—";
  return new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Formatea fecha para display con conversión timezone
 * Convierte ISO (2024-12-31T...) a zona local Perú (America/Lima)
 * Resultado: DD/MM/YYYY
 */
export function formatDateDisplay(date?: string | null): string {
  if (!date) return "—";

  const str = String(date).trim();
  if (!str) return "—";

  // Ya está en formato DD/MM/YYYY
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(str)) {
    return str;
  }

  // ISO formato (2024-12-31T... o 2024-12-31)
  try {
    const utcDate = new Date(str);
    if (isNaN(utcDate.getTime())) return "—";
    
    // Convertir UTC → Zona local Perú
    const localDate = toZonedTime(utcDate, 'America/Lima');
    
    return localDate.toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

/**
 * Formatea fecha LOCAL (YYYY-MM-DD) SIN conversión de timezone
 * Usada en modales de confirmación donde el usuario ve lo que ingresó
 * Ejemplo: "2026-10-20" → "20/10/2026" (tal cual lo ingresó)
 */
export function formatDateDisplayLocal(date?: string | null): string {
  if (!date) return "—";

  const str = String(date).trim();
  if (!str) return "—";

  // Ya está en formato DD/MM/YYYY
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(str)) {
    return str;
  }

  // Formato YYYY-MM-DD (sin timezone)
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [year, month, day] = str.split("-");
    return `${day}/${month}/${year}`;
  }

  // ISO formato con timestamp: extraer solo la parte fecha
  if (str.includes("T")) {
    const datePart = str.split("T")[0];
    if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
      const [year, month, day] = datePart.split("-");
      return `${day}/${month}/${year}`;
    }
  }

  return "—";
}

/**
 * Formatea tamaño de archivo a string legible
 * Ejemplo: 5242880 → "5 MB"
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

/**
 * Valida si un archivo es imagen
 */
export function isValidImage(file: File): boolean {
  return file.type.startsWith("image/");
}

/**
 * Valida si tamaño de archivo es válido (≤ 5 MB)
 */
export function isValidFileSize(file: File, maxSizeMB: number = 5): boolean {
  return file.size <= maxSizeMB * 1024 * 1024;
}

/**
 * Obtiene extensión de archivo
 */
export function getFileExtension(filename: string): string {
  return filename.split(".").pop()?.toLowerCase() || "";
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
