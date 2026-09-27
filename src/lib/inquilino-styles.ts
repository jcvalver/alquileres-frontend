/**
 * Utilidades de estilos para el módulo de Inquilinos
 * Centraliza clases Tailwind y lógica de presentación
 * Reutiliza funciones compartidas de common-styles.ts
 */

// Importar y re-exportar funciones compartidas
import { getActionButtonColor, getActionButtonHoverClass, formatPhonePE } from "./common-styles";
export { getActionButtonColor, getActionButtonHoverClass, formatPhonePE };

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

export default {
  getStatusBadgeClass,
  getStatusLabel,
  getBadgeClasses,
  getActionButtonColor,
  getActionButtonHoverClass,
  formatPhonePE,
};
