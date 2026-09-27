/**
 * Estilos y utilidades para el módulo Propietarios
 * Centraliza lógica de estilos, formatos y badges
 */

/**
 * Formatea número telefónico peruano
 * Ejemplo: "987654321" -> "+51 987 654 321"
 */
export function formatPhonePE(phone?: string | null): string {
  if (!phone) return "—";
  const digits = String(phone).replace(/\D/g, "");
  if (!digits) return "—";
  const local = digits.startsWith("51") ? digits.slice(2) : digits;
  const groups = local.match(/.{1,3}/g) || [local];
  return `+51 ${groups.join(" ")}`.trim();
}

/**
 * Retorna las clases Tailwind para el badge de estado activo/inactivo
 */
export function getStatusBadgeClass(activo?: boolean): string {
  if (activo) {
    return "bg-green-50 text-green-700";
  }
  return "bg-red-50 text-red-600";
}

/**
 * Retorna la etiqueta del estado (Activo/Inactivo)
 */
export function getStatusLabel(activo?: boolean): string {
  return activo ? "Activo" : "Inactivo";
}

/**
 * Retorna clases CSS generales para badges
 */
export function getBadgeClasses(activo?: boolean): string {
  return `inline-block px-2 py-0.5 rounded text-xs font-semibold ${getStatusBadgeClass(activo)}`;
}
