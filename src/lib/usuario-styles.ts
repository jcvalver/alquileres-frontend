/**
 * Utilidades de estilos para el módulo de Usuarios
 * Centraliza clases Tailwind y lógica de presentación
 */

type Role = "admin" | "propietario" | "inquilino" | string;

/**
 * Obtiene las clases Tailwind para el badge del rol
 */
export function getRolBadgeClass(rol: Role): string {
  const rolNormalized = rol?.toLowerCase() || "";
  
  switch (rolNormalized) {
    case "admin":
      return "bg-red-50 text-red-700";
    case "propietario":
      return "bg-blue-50 text-blue-700";
    case "inquilino":
      return "bg-green-50 text-green-700";
    default:
      return "bg-gray-50 text-gray-700";
  }
}

/**
 * Obtiene la etiqueta completa del rol con formato
 */
export function getRolLabel(rol: Role): string {
  const rolNormalized = rol?.toLowerCase() || "";
  return rolNormalized.charAt(0).toUpperCase() + rolNormalized.slice(1);
}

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
 * Obtiene las clases de la clase completa para un badge
 * Incluye estilos base + específicos del tipo
 */
export function getBadgeClasses(
  type: "rol" | "status",
  value: Role | boolean
): string {
  const baseClasses = "text-xs font-semibold px-2 py-1 rounded";
  
  if (type === "rol") {
    return `${baseClasses} ${getRolBadgeClass(value as Role)}`;
  } else {
    return `${baseClasses} ${getStatusBadgeClass(value as boolean)}`;
  }
}

/**
 * Obtiene el color para texto inline (sin fondo)
 */
export function getRolTextColor(rol: Role): string {
  const rolNormalized = rol?.toLowerCase() || "";
  
  switch (rolNormalized) {
    case "admin":
      return "text-red-600";
    case "propietario":
      return "text-blue-600";
    case "inquilino":
      return "text-green-600";
    default:
      return "text-gray-600";
  }
}

/**
 * Obtiene el color de fondo hover para botones de acción
 */
export function getActionButtonHoverClass(action: "edit" | "delete" | "password"): string {
  switch (action) {
    case "edit":
      return "hover:bg-indigo-50";
    case "password":
      return "hover:bg-amber-50";
    case "delete":
      return "hover:bg-red-50";
    default:
      return "hover:bg-gray-50";
  }
}

/**
 * Obtiene el color del icono para botones de acción
 */
export function getActionButtonColor(action: "edit" | "delete" | "password"): string {
  switch (action) {
    case "edit":
      return "text-indigo-600";
    case "password":
      return "text-amber-600";
    case "delete":
      return "text-red-500";
    default:
      return "text-gray-600";
  }
}
