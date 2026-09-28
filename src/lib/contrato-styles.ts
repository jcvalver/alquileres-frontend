/**
 * Estilos y utilidades para el módulo Contratos
 * Centraliza lógica de estilos, formatos y badges
 * Reutiliza funciones compartidas de common-styles.ts
 */

// Importar y re-exportar funciones compartidas
import { getActionButtonColor, getActionButtonHoverClass } from "./common-styles";
export { getActionButtonColor, getActionButtonHoverClass };

/**
 * Convierte fecha raw (YYYY-MM-DD o ISO) a formato legible DD/MM/YYYY
 * @param raw - Fecha en formato ISO o YYYY-MM-DD
 * @returns Fecha formateada como DD/MM/YYYY o "—" si está vacía
 */
export function formatDate(raw?: string | null): string {
  if (!raw) return "—";
  const s = String(raw);
  const datePart = s.split("T")[0]; // Extraer YYYY-MM-DD sin zona horaria
  const [year, month, day] = datePart.split("-");
  if (!year || !month || !day) return "—";
  return `${day}/${month}/${year}`;
}

/**
 * Formatea número como moneda peruana (PEN)
 * @param n - Número a formatear
 * @returns Moneda formateada como "S/ X,XXX.XX" o "S/ 0.00" si vacío
 */
export function formatMoney(n: number | string | undefined): string {
  if (n === undefined || n === null) return "S/ 0.00";
  return Number(n).toLocaleString("es-PE", {
    style: "currency",
    currency: "PEN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Obtiene las clases Tailwind para el badge de estado de contrato
 * Estados: activo (verde), vencido (amarillo), finalizado (gris)
 * @param estado - Estado del contrato
 * @returns Clases Tailwind para el badge
 */
export function getEstadoBadgeClass(estado?: string | null): string {
  switch (estado) {
    case "activo":
      return "bg-green-50 text-green-700";
    case "vencido":
      return "bg-yellow-50 text-yellow-700";
    case "finalizado":
      return "bg-gray-50 text-gray-600";
    default:
      return "bg-slate-50 text-slate-600";
  }
}

/**
 * Etiqueta legible del estado
 * @param estado - Estado del contrato
 * @returns Etiqueta capitalizada
 */
export function getEstadoLabel(estado?: string | null): string {
  switch (estado) {
    case "activo":
      return "Activo";
    case "vencido":
      return "Vencido";
    case "finalizado":
      return "Finalizado";
    default:
      return "Desconocido";
  }
}

/**
 * Obtiene clases completas para un badge de estado
 * @param estado - Estado del contrato
 * @returns Clases Tailwind completas con padding, bordes, etc
 */
export function getBadgeClasses(estado?: string | null): string {
  return `inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${getEstadoBadgeClass(estado)}`;
}
