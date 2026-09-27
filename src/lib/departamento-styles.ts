/**
 * Departamento Styling Utilities
 * Centraliza toda la lógica de estilos para evitar duplicación
 */

export function getEstadoBadgeClass(estado?: string | null): string {
  switch (estado) {
    case "disponible":
      return "bg-green-50 text-green-700";
    case "ocupado":
      return "bg-blue-50 text-blue-700";
    case "mantenimiento":
      return "bg-yellow-50 text-yellow-700";
    case "inactivo":
      return "bg-red-50 text-red-600";
    default:
      return "bg-gray-50 text-gray-500";
  }
}

export function getEstadoLabel(estado?: string | null): string {
  switch (estado) {
    case "disponible":
      return "Disponible";
    case "ocupado":
      return "Ocupado";
    case "mantenimiento":
      return "Mantenimiento";
    case "inactivo":
      return "Inactivo";
    default:
      return "Desconocido";
  }
}

export function getContratoStatusClass(tieneContrato?: boolean): string {
  return tieneContrato ? "bg-indigo-50 text-indigo-700" : "bg-gray-50 text-gray-500";
}

export function getContratoLabel(tieneContrato?: boolean): string {
  return tieneContrato ? "Activo" : "Sin contrato";
}

export function getBadgeClasses(estado?: string | null): string {
  return `px-2 py-0.5 rounded-full text-xs font-semibold inline-block ${getEstadoBadgeClass(estado)}`;
}

export function getActionButtonColor(action: "edit" | "delete"): string {
  return action === "edit" ? "text-indigo-600" : "text-red-500";
}

export function getActionButtonHoverClass(action: "edit" | "delete"): string {
  return action === "edit" ? "hover:bg-indigo-50" : "hover:bg-red-50";
}

export function formatMoney(n: number | string | undefined): string {
  if (n === undefined || n === null) return "S/ 0.00";
  return Number(n).toLocaleString("es-PE", {
    style: "currency",
    currency: "PEN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
