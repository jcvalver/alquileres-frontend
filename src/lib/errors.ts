export type ApiErrorPayload = {
  status?: number;
  code?: string;
  message?: string;
  error?: string;
  details?: unknown;
  traceId?: string;
  timestamp?: string;
  [key: string]: unknown;
};

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;
  traceId?: string;
  timestamp?: string;
  raw?: unknown;

  constructor(
    message: string,
    init: {
      status: number;
      code?: string;
      details?: unknown;
      traceId?: string;
      timestamp?: string;
      raw?: unknown;
    } = { status: 500 },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.details = init.details;
    this.traceId = init.traceId;
    this.timestamp = init.timestamp;
    this.raw = init.raw;
  }
}

function isJsonContentType(value: string | null) {
  return Boolean(value && value.toLowerCase().includes("application/json"));
}

export async function parseApiError(response: Response, fallbackMessage = "Error del servidor") {
  let payload: ApiErrorPayload | null = null;

  try {
    const contentType = response.headers.get("content-type");

    if (isJsonContentType(contentType)) {
      payload = (await response.clone().json().catch(() => null)) as ApiErrorPayload | null;
    }

    if (!payload) {
      const text = await response.clone().text().catch(() => "");
      payload = text ? { message: text } : null;
    }
  } catch {
    payload = null;
  }

  const message = payload?.message ?? payload?.error ?? fallbackMessage;

  return new ApiError(message, {
    status: response.status,
    code: payload?.code,
    details: payload?.details,
    traceId: payload?.traceId,
    timestamp: payload?.timestamp,
    raw: payload,
  });
}

export async function assertApiOk(response: Response, fallbackMessage = "Error del servidor") {
  if (response.ok) return response;
  throw await parseApiError(response, fallbackMessage);
}

export const ERROR_MESSAGE_BY_CODE: Record<string, string> = {
  AUTH_NO_TOKEN: "Tu sesión expiró. Volvé a iniciar sesión.",
  AUTH_INVALID_TOKEN: "La sesión es inválida. Volvé a iniciar sesión.",
  AUTH_FORBIDDEN: "No tenés permisos para realizar esta acción.",
  AUTH_INVALID_CREDENTIALS: "Credenciales inválidas.",
  VALIDATION_FAILED: "Verificá los datos ingresados.",
  RESOURCE_NOT_FOUND: "No se encontró el recurso solicitado.",
  CONFLICT_DUPLICATE: "Ya existe un registro con esos datos.",
  DEPENDENCY_CONFLICT: "Este registro está siendo usado por otros datos y no puede eliminarse.",
  FILE_TOO_LARGE: "El archivo es demasiado grande.",
  FILE_INVALID_FIELD: "El archivo no tiene el formato esperado.",
  FILE_UPLOAD_ERROR: "No se pudo subir el archivo.",
  INTERNAL_ERROR: "Ocurrió un error interno del servidor.",
  SERVICE_UNAVAILABLE: "El servicio no está disponible en este momento.",
};

export function getErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;

  const candidate = error as Record<string, unknown>;
  if (typeof candidate.code === "string" && candidate.code.trim()) return candidate.code;
  if (candidate.raw && typeof candidate.raw === "object") {
    const raw = candidate.raw as Record<string, unknown>;
    if (typeof raw.code === "string" && raw.code.trim()) return raw.code;
  }

  return undefined;
}

export function getErrorMessage(error: unknown, fallback = "Ocurrió un error") {
  if (typeof error === "string") {
    return error.trim() || fallback;
  }

  if (!error || typeof error !== "object") {
    return fallback;
  }

  const candidate = error as Record<string, unknown>;

  const message =
    typeof candidate.message === "string" && candidate.message.trim()
      ? candidate.message
      : typeof candidate.error === "string" && candidate.error.trim()
        ? candidate.error
        : undefined;

  if (message) {
    return message;
  }

  const code = getErrorCode(error);
  if (code && ERROR_MESSAGE_BY_CODE[code]) {
    return ERROR_MESSAGE_BY_CODE[code];
  }

  return fallback;
}
