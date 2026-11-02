import { useState, useCallback, useEffect } from "react";
import toast from "react-hot-toast";
import { apiFetch } from "../lib/api";
import { getErrorMessage } from "../lib/errors";
import { API_BASE_URL } from "../config/env";

// ============================================================================
// INTERFACES
// ============================================================================

interface EstadoPago {
  id: number;
  nombre: string;
}

interface TipoPago {
  id: number;
  nombre: string;
  contrato_id?: number | null;
}

interface Pago {
  id: number;
  periodo: string;
  fecha_pago?: string;
  monto_esperado: number;
  monto_pagado?: number;
  metodo: string;
  estado_id?: number;
  estado?: { id: number; nombre: string };
  notas?: string;
  tipo_pago_id?: number;
  tipo_pago?: { id: number; nombre: string };
  comprobante_pago?: string;
  comprobante_url?: string;
  recibo_pago?: string;
  recibo_url?: string;
}

interface ContratoPagos {
  contrato_id: number;
  inquilino: string;
  departamento: string;
  estado_contrato?: { nombre?: string | null };
  pagos: Pago[];
}

/**
 * Helper: Determina si tipo_pago es "alquiler"
 */
function isAlquiler(tipoNombre?: string): boolean {
  if (!tipoNombre) return false;
  const normalized = tipoNombre.toLowerCase();
  return normalized.includes("alquiler") || normalized.includes("renta");
}

/**
 * Convierte ruta relativa a URL absoluta si es necesario
 */
function ensureAbsoluteUrl(u?: string | null | undefined): string | undefined {
  if (!u) return undefined;
  const s = String(u).trim();
  if (!s) return undefined;
  if (/^https?:\/\//i.test(s) || s.startsWith("//")) return s;
  return s.startsWith("/") ? `${API_BASE_URL}${s}` : `${API_BASE_URL}/${s}`;
}

/**
 * Normaliza URLs de un pago individual
 * Convierte rutas relativas a absolutas y maneja fallbacks desde comprobante_pago/recibo_pago
 */
function normalizePago(pago: Pago): Pago {
  return {
    ...pago,
    comprobante_url: ensureAbsoluteUrl(pago.comprobante_url) ?? 
      (pago.comprobante_pago ? `${API_BASE_URL}/${pago.comprobante_pago}` : undefined),
    recibo_url: ensureAbsoluteUrl((pago as any).recibo_url) ?? 
      ((pago as any).recibo_pago ? `${API_BASE_URL}/${(pago as any).recibo_pago}` : undefined),
  };
}

// ============================================================================
// HOOK
// ============================================================================

/**
 * Hook para manejar datos de contratos y sus pagos
 * Gestión de acordeón, filtrado por tipo de pago, carga de datos
 */
export function usePagosContract() {
  // =========================================================================
  // STATE
  // =========================================================================
  const [contratos, setContratos] = useState<ContratoPagos[]>([]);
  const [estadosPago, setEstadosPago] = useState<EstadoPago[]>([]);
  const [tiposPago, setTiposPago] = useState<TipoPago[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Acordeón: qué contrato está abierto
  const [openAccordion, setOpenAccordion] = useState<string | undefined>(undefined);

  // Tabs: filtro por tipo de pago por contrato: 'all' | tipoId
  const [activeTipoTab, setActiveTipoTab] = useState<{
    [contratoId: number]: number | "all";
  }>({});

  // =========================================================================
  // DATA LOADERS
  // =========================================================================

  /**
   * Carga contratos con sus pagos agrupados
   */
  const loadContratos = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/pagos/agrupados`);
      const raw: ContratoPagos[] = await res.json();

      // Normalizar URLs: convertir relativas a absolutas
      const normalized = (raw || []).map((c) => ({
        ...c,
        pagos: (c.pagos || []).map((p) => normalizePago(p)),
      }));

      setContratos(normalized);
      setError("");
    } catch (e: any) {
      const message = getErrorMessage(e, "Error al cargar contratos");
      setError(message);
      toast.error(message);
    }
  }, []);

  /**
   * Carga estados de pago
   */
  const loadEstados = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/estadosPago`);
      const data: EstadoPago[] = await res.json();
      setEstadosPago(data || []);
    } catch (e: any) {
      console.error("Error al cargar estados de pago:", e);
    }
  }, []);

  /**
   * Carga tipos de pago
   */
  const loadTipos = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/tiposPago`);
      const data: TipoPago[] = await res.json();
      setTiposPago(data || []);
    } catch (e: any) {
      console.error("Error al cargar tipos de pago:", e);
    }
  }, []);

  /**
   * Carga todos los datos (contratos, estados, tipos)
   */
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([loadContratos(), loadEstados(), loadTipos()]);
    } finally {
      setLoading(false);
    }
  }, [loadContratos, loadEstados, loadTipos]);

  // Cargar datos en mount
  useEffect(() => {
    void loadData();
  }, [loadData]);

  // =========================================================================
  // ACCORDION CONTROL
  // =========================================================================

  const toggleAccordion = useCallback((contratoId: number) => {
    setOpenAccordion((prev) => {
      const key = String(contratoId);
      return prev === key ? undefined : key;
    });
  }, []);

  const isAccordionOpen = useCallback(
    (contratoId: number) => openAccordion === String(contratoId),
    [openAccordion]
  );

  // =========================================================================
  // TAB FILTERING
  // =========================================================================

  /**
   * Obtiene los tipos de pago disponibles para un contrato
   */
  const getAvailableTiposForContrato = useCallback(
    (contratoId: number): TipoPago[] => {
      return tiposPago.filter((t) => !t.contrato_id || t.contrato_id === contratoId);
    },
    [tiposPago]
  );

  /**
   * Establece el tab activo para un contrato
   */
  const setActiveTipo = useCallback((contratoId: number, tipoId: number | "all") => {
    setActiveTipoTab((prev) => ({
      ...prev,
      [contratoId]: tipoId,
    }));
  }, []);

  /**
   * Obtiene el tab activo para un contrato
   */
  const getActiveTipo = useCallback(
    (contratoId: number) => activeTipoTab[contratoId] ?? "all",
    [activeTipoTab]
  );

  /**
   * Filtra pagos de un contrato según tipo activo
   * Usa fallback a tipo_pago?.id si tipo_pago_id no existe
   */
  const getFilteredPagos = useCallback(
    (contratoId: number, pagos: Pago[]): Pago[] => {
      const activeTipo = getActiveTipo(contratoId);
      if (activeTipo === "all") return pagos;
      return pagos.filter((p) => (p.tipo_pago_id ?? p.tipo_pago?.id) === activeTipo);
    },
    [getActiveTipo]
  );

  // =========================================================================
  // DATA UPDATES
  // =========================================================================

  /**
   * Agrega un pago a un contrato específico (optimistic update)
   */
  const addPagoToContrato = useCallback((contratoId: number, nuevoPago: Pago) => {
    setContratos((prev) =>
      prev.map((c) =>
        c.contrato_id === contratoId
          ? {
              ...c,
              pagos: [...c.pagos, nuevoPago],
            }
          : c
      )
    );
  }, []);

  /**
   * Actualiza un pago en un contrato específico
   */
  const updatePagoInContrato = useCallback(
    (contratoId: number, pagoId: number, actualizado: Pago) => {
      setContratos((prev) =>
        prev.map((c) =>
          c.contrato_id === contratoId
            ? {
                ...c,
                pagos: c.pagos.map((p) => (p.id === pagoId ? actualizado : p)),
              }
            : c
        )
      );
    },
    []
  );

  /**
   * Elimina un pago de un contrato
   */
  const deletePagoFromContrato = useCallback((contratoId: number, pagoId: number) => {
    setContratos((prev) =>
      prev.map((c) =>
        c.contrato_id === contratoId
          ? {
              ...c,
              pagos: c.pagos.filter((p) => p.id !== pagoId),
            }
          : c
      )
    );
  }, []);

  // =========================================================================
  // EXPORTS
  // =========================================================================

  return {
    // Data
    contratos,
    setContratos,
    estadosPago,
    tiposPago,
    loading,
    error,

    // Loaders
    loadData,
    loadContratos,
    loadEstados,
    loadTipos,

    // Accordion
    openAccordion,
    toggleAccordion,
    isAccordionOpen,

    // Tabs & Filtering
    activeTipoTab,
    setActiveTipo,
    getActiveTipo,
    getAvailableTiposForContrato,
    getFilteredPagos,
    isAlquiler,

    // Data Updates
    addPagoToContrato,
    updatePagoInContrato,
    deletePagoFromContrato,

    // Utilities
    normalizePago,
    ensureAbsoluteUrl,
  };
}
