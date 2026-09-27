/**
 * Estilos y utilidades para el módulo Propietarios
 * Centraliza lógica de estilos, formatos y badges
 * Reutiliza funciones compartidas de common-styles.ts
 */

// Importar y re-exportar funciones compartidas
import { getActionButtonColor, getActionButtonHoverClass, formatPhonePE } from "./common-styles";
export { getActionButtonColor, getActionButtonHoverClass, formatPhonePE };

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
