/**
 * ESTILOS Y UTILIDADES COMPARTIDAS
 * Funciones reutilizables en múltiples módulos
 * Evita duplicación de código entre Inquilinos, Departamentos, Propietarios, Contratos, Pagos
 */

/**
 * Obtiene el color de texto para botones de acción (Editar/Eliminar)
 * @param action - Tipo de acción: "edit" (azul) o "delete" (rojo)
 * @returns Clases Tailwind para color del texto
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
 * Obtiene las clases hover para botones de acción (Editar/Eliminar)
 * @param action - Tipo de acción: "edit" (indigo) o "delete" (red)
 * @returns Clases Tailwind para efecto hover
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
 * Formatea número telefónico peruano
 * Convierte "987654321" a "+51 987 654 321"
 * @param phone - Teléfono sin formato (9 dígitos)
 * @returns Teléfono formateado o "—" si está vacío
 */
export function formatPhonePE(phone?: string | null): string {
  if (!phone) return "—";
  const digits = String(phone).replace(/\D/g, "");
  if (!digits) return "—";
  const local = digits.startsWith("51") ? digits.slice(2) : digits;
  const groups = local.match(/.{1,3}/g) || [local];
  return `+51 ${groups.join(" ")}`.trim();
}
