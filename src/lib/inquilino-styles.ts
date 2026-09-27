/**
 * Utilidades de estilos para el módulo de Inquilinos
 * Centraliza clases Tailwind y lógica de presentación
 */

/**
 * Obtiene las clases Tailwind para el badge de estado
 */
export function getStatusBadgeClass(activo: boolean): string {
  return activo
    ? "bg-green-50 text-green-700"
    : "bg-red-50 text-red-600";
}

/**
 * Obtiene la etiqueta del estado
 */
export function getStatusLabel(activo: boolean): string {
  return activo ? "Activo" : "Inactivo";
}

/**
 * Obtiene las clases de la clase completa para un badge de estado
 */
export function getBadgeClasses(activo: boolean): string {
  const baseClasses = "text-xs font-semibold px-2 py-1 rounded";
  return `${baseClasses} ${getStatusBadgeClass(activo)}`;
}

/**
 * Obtiene el color para botón de acción
 */
export function getActionButtonColor(action: "edit" | "delete"): string {
  switch (action) {
    case "edit":
      return "text-indigo-600";
    case "delete":
      return "text-red-500";
    default:
      return "text-gray-600";
  }
}

/**
 * Obtiene la clase hover para botón de acción
 */
export function getActionButtonHoverClass(action: "edit" | "delete"): string {
  switch (action) {
    case "edit":
      return "hover:bg-indigo-50";
    case "delete":
      return "hover:bg-red-50";
    default:
      return "hover:bg-gray-50";
  }
}

/**
 * Formatea teléfono peruano
 */
export function formatPhonePE(phone?: string | null): string {
  if (!phone) return "—";
  const digits = String(phone).replace(/\D/g, "");
  if (!digits) return "—";
  const local = digits.startsWith("51") ? digits.slice(2) : digits;
  const groups = local.match(/.{1,3}/g) || [local];
  return `+51 ${groups.join(" ")}`.trim();
}

export default {
  getStatusBadgeClass,
  getStatusLabel,
  getBadgeClasses,
  getActionButtonColor,
  getActionButtonHoverClass,
  formatPhonePE,
};
