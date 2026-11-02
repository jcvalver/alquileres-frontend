import React, { useEffect } from "react";
import { X, Download, Copy, Eye } from "lucide-react";
import { Button } from "../ui/button";
import {
  formatCurrencySol,
  getEstadoPagoLabel,
  getEstadoPagoBadgeClasses,
} from "../../lib/pagos-styles";
import {
  formatDateForDisplay,
  formatPeriodo,
  downloadFile,
  isSafeUrl,
  copyToClipboard,
} from "../../lib/pagos-utils";

interface Pago {
  id: number;
  periodo: string;
  fecha_pago?: string;
  monto_esperado: number;
  monto_pagado?: number;
  metodo: string;
  estado?: { id: number; nombre: string };
  estado_id?: number;
  notas?: string;
  tipo_pago_id?: number;
  tipo_pago?: { id: number; nombre: string };
  comprobante_pago?: string;
  comprobante_url?: string;
  recibo_pago?: string;
  recibo_url?: string;
}

interface Props {
  isOpen: boolean;
  pago: Pago | null;
  onClose: () => void;
}

export function PagoViewModal({ isOpen, pago, onClose }: Props) {
  const [downloadingIds, setDownloadingIds] = React.useState<number[]>([]);
  const [downloadingReciboIds, setDownloadingReciboIds] = React.useState<number[]>([]);

  // Scroll lock - DEBE estar antes del early return
  useEffect(() => {
    if (isOpen) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      document.body.style.paddingRight = `${scrollbarWidth}px`;
      return () => {
        document.body.style.overflow = "";
        document.body.style.paddingRight = "";
      };
    }
  }, [isOpen]);

  if (!isOpen || !pago) return null;

  const handleDownloadComprobante = async () => {
    const url = pago.comprobante_url || (pago.comprobante_pago ? `${window.location.origin}/api/uploads/${pago.comprobante_pago}` : null);
    if (!url || !pago.id) return;

    setDownloadingIds((prev) => [...prev, pago.id]);
    try {
      const fileName = `comprobante-${pago.periodo}.jpg`;
      await downloadFile(url, fileName);
    } finally {
      setDownloadingIds((prev) => prev.filter((id) => id !== pago.id));
    }
  };

  const handleDownloadRecibo = async () => {
    const url = (pago as any).recibo_url || ((pago as any).recibo_pago ? `${window.location.origin}/api/uploads/${(pago as any).recibo_pago}` : null);
    if (!url || !pago.id) return;

    setDownloadingReciboIds((prev) => [...prev, pago.id]);
    try {
      const fileName = `recibo-${pago.periodo}.jpg`;
      await downloadFile(url, fileName);
    } finally {
      setDownloadingReciboIds((prev) => prev.filter((id) => id !== pago.id));
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-gray-600" />
            <h2 className="text-lg font-semibold">Detalles del Pago</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            type="button"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Información Principal */}
          <div className="space-y-4">
            {/* Período y Fecha */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Período</p>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {formatPeriodo(pago.periodo)}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Fecha de Pago</p>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {formatDateForDisplay(pago.fecha_pago)}
                </p>
              </div>
            </div>

            {/* Monto Pagado y Tipo */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Monto Pagado</p>
                <p className="text-lg font-semibold text-gray-600 mt-1">
                  {formatCurrencySol(pago.monto_pagado)}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Tipo de Pago</p>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {pago.tipo_pago?.nombre || "—"}
                </p>
              </div>
            </div>

            {/* Estado */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Estado</p>
              <div className="mt-2">
                <span className={getEstadoPagoBadgeClasses(pago.estado?.nombre)}>
                  {getEstadoPagoLabel(pago.estado?.nombre)}
                </span>
              </div>
            </div>
          </div>

          {/* Archivos */}
          <div className="border-t pt-6 space-y-4">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Adjuntos</h3>

            {/* Recibo */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                Recibo de Pago
              </label>
              {(pago as any).recibo_url || (pago as any).recibo_pago ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <img
                      src={(pago as any).recibo_url || `${window.location.origin}/api/uploads/${(pago as any).recibo_pago}`}
                      alt="Recibo"
                      className="w-16 h-12 object-cover border rounded"
                    />
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleDownloadRecibo}
                        disabled={downloadingReciboIds.includes(pago.id)}
                        className="text-indigo-600 hover:bg-indigo-50"
                        title="Descargar recibo"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => copyToClipboard((pago as any).recibo_url || "")}
                        className="text-gray-600 hover:bg-gray-100"
                        title="Copiar enlace"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      {isSafeUrl((pago as any).recibo_url) && (
                        <a
                          href={(pago as any).recibo_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline"
                        >
                          Abrir
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-400">—</p>
              )}
            </div>

            {/* Comprobante */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                Comprobante de Pago
              </label>
              {pago.comprobante_url || pago.comprobante_pago ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <img
                      src={pago.comprobante_url || `${window.location.origin}/api/uploads/${pago.comprobante_pago}`}
                      alt="Comprobante"
                      className="w-16 h-12 object-cover border rounded"
                    />
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleDownloadComprobante}
                        disabled={downloadingIds.includes(pago.id)}
                        className="text-indigo-600 hover:bg-indigo-50"
                        title="Descargar comprobante"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => copyToClipboard(pago.comprobante_url || "")}
                        className="text-gray-600 hover:bg-gray-100"
                        title="Copiar enlace"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      {isSafeUrl(pago.comprobante_url) && (
                        <a
                          href={pago.comprobante_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline"
                        >
                          Abrir
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-400">—</p>
              )}
            </div>
          </div>

          {/* Notas */}
          {pago.notas && (
            <div className="border-t pt-6">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Notas</p>
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap bg-gray-50 p-3 rounded border border-gray-200">
                {pago.notas}
              </p>
            </div>
          )}

          {/* Botón Cerrar */}
          <div className="border-t pt-6 flex justify-end">
            <Button
              variant="outline"
              onClick={onClose}
              className="min-w-24 px-6"
            >
              Cerrar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
