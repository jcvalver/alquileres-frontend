import React from "react";
import { Edit2, Trash2, FileText, Download, Eye } from "lucide-react";
import { Button } from "./ui/button";
import { formatCurrencySol, getEstadoPagoBadgeClasses, getEstadoPagoLabel, getActionButtonColor, getActionButtonHoverClass } from "../lib/pagos-styles";
import { formatDateForDisplay, formatPeriodo, downloadFile } from "../lib/pagos-utils";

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
  pagos: Pago[];
  loading: boolean;
  writeEnabled: boolean;
  onEdit: (pago: Pago) => void;
  onDelete: (pagoId: number) => void;
  onView: (pago: Pago) => void;
}

export function PagosTable({
  pagos,
  loading,
  writeEnabled,
  onEdit,
  onDelete,
  onView,
}: Props) {
  const [downloadingReciboIds, setDownloadingReciboIds] = React.useState<number[]>([]);
  const [downloadingComprobanteIds, setDownloadingComprobanteIds] = React.useState<number[]>([]);

  const handleDownload = async (pago: Pago, fileType: "comprobante" | "recibo") => {
    const url =
      fileType === "comprobante" ? pago.comprobante_url : pago.recibo_url;
    if (!url) return;

    const setters = fileType === "comprobante" 
      ? { add: (id: number) => setDownloadingComprobanteIds(prev => [...prev, id]), remove: (id: number) => setDownloadingComprobanteIds(prev => prev.filter(x => x !== id)) }
      : { add: (id: number) => setDownloadingReciboIds(prev => [...prev, id]), remove: (id: number) => setDownloadingReciboIds(prev => prev.filter(x => x !== id)) };

    setters.add(pago.id);
    try {
      const fileName = `${fileType}-${pago.periodo}.jpg`;
      await downloadFile(url, fileName);
    } finally {
      setters.remove(pago.id);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <p className="text-gray-500">Cargando pagos...</p>
      </div>
    );
  }

  if (pagos.length === 0) {
    return (
      <div className="flex justify-center items-center py-12">
        <p className="text-gray-500">No hay pagos registrados</p>
      </div>
    );
  }

  // =========================================================================
  // DESKTOP VIEW (table)
  // =========================================================================
  return (
    <>
      {/* Desktop Table */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">#</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Período</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Fecha Pago</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Pagado</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Estado</th>
              <th className="px-4 py-3 text-center font-semibold text-gray-700">Archivos</th>
              {writeEnabled && (
                <th className="px-4 py-3 text-center font-semibold text-gray-700">Acciones</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y">
            {pagos.map((pago, idx) => (
              <tr
                key={pago.id}
                className={`${
                  idx % 2 === 0 ? "bg-white" : "bg-gray-50"
                } hover:bg-gray-100 transition-colors`}
              >
                <td className="px-4 py-3 text-gray-900">{idx + 1}</td>
                <td className="px-4 py-3 text-gray-900 font-medium">
                  {formatPeriodo(pago.periodo)}
                </td>
                <td className="px-4 py-3 text-gray-700">
                  {formatDateForDisplay(pago.fecha_pago)}
                </td>
                <td className="px-4 py-3 font-semibold text-slate-800">
                  {formatCurrencySol(pago.monto_pagado)}
                </td>
                <td className="px-4 py-3 ">
                  <span className={getEstadoPagoBadgeClasses(pago.estado?.nombre)}>
                    {getEstadoPagoLabel(pago.estado?.nombre)}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <div className="flex justify-center gap-2">
                    {/* Recibo - FileText icon */}
                    {(pago.recibo_url || pago.recibo_pago) ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDownload(pago, "recibo")}
                        disabled={downloadingReciboIds.includes(pago.id)}
                        title="Descargar recibo"
                        className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors"
                      >
                        <FileText className="w-4 h-4" />
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled
                        title="Sin recibo"
                        className="bg-indigo-50/20 text-indigo-300"
                        tabIndex={-1}
                      >
                        <FileText className="w-4 h-4" />
                      </Button>
                    )}

                    {/* Comprobante - Download icon */}
                    {(pago.comprobante_url || pago.comprobante_pago) ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDownload(pago, "comprobante")}
                        disabled={downloadingComprobanteIds.includes(pago.id)}
                        title="Descargar comprobante"
                        className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled
                        title="Sin comprobante"
                        className="bg-indigo-50/40 text-indigo-300"
                        tabIndex={-1}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </td>
                {writeEnabled && (
                  <td className="px-4 py-3 text-center">
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => onView(pago)}
                        className="text-gray-600 hover:bg-gray-100 p-1.5 rounded transition-colors"
                        title="Ver detalles"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onEdit(pago)}
                        className={`${getActionButtonColor(
                          "edit"
                        )} ${getActionButtonHoverClass(
                          "edit"
                        )} p-1.5 rounded transition-colors`}
                        title="Editar"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(pago.id)}
                        className={`${getActionButtonColor(
                          "delete"
                        )} ${getActionButtonHoverClass(
                          "delete"
                        )} p-1.5 rounded transition-colors`}
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="sm:hidden space-y-3">
        {pagos.map((pago) => (
          <div
            key={pago.id}
            className="bg-white border rounded-lg p-4 space-y-3"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {formatPeriodo(pago.periodo)}
                </p>
                <p className="text-xs text-gray-500">
                  {formatDateForDisplay(pago.fecha_pago)}
                </p>
              </div>
              <span className={getEstadoPagoBadgeClasses(pago.estado?.nombre)}>
                {getEstadoPagoLabel(pago.estado?.nombre)}
              </span>
            </div>

            <div>
              <p className="text-xs text-gray-500">Pagado</p>
              <p className="font-semibold text-blue-600">
                {formatCurrencySol(pago.monto_pagado)}
              </p>
            </div>

            {pago.notas && (
              <div className="text-xs border-t pt-2">
                <p className="text-gray-500">Notas: {pago.notas}</p>
              </div>
            )}

            <div className="flex flex-wrap gap-2 border-t pt-2">
              {/* Recibo - Mobile */}
              {(pago.recibo_url || pago.recibo_pago) ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDownload(pago, "recibo")}
                  disabled={downloadingReciboIds.includes(pago.id)}
                  className="text-xs bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors"
                >
                  <FileText className="w-3 h-3 mr-1" />
                  Recibo
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled
                  className="text-xs bg-indigo-50/20 text-indigo-300"
                  tabIndex={-1}
                >
                  <FileText className="w-3 h-3 mr-1" />
                  Recibo
                </Button>
              )}

              {/* Comprobante - Mobile */}
              {(pago.comprobante_url || pago.comprobante_pago) ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDownload(pago, "comprobante")}
                  disabled={downloadingComprobanteIds.includes(pago.id)}
                  className="text-xs bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors"
                >
                  <Download className="w-3 h-3 mr-1" />
                  Comprobante
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled
                  className="text-xs bg-indigo-50/40 text-indigo-300"
                  tabIndex={-1}
                >
                  <Download className="w-3 h-3 mr-1" />
                  Comprobante
                </Button>
              )}

              {writeEnabled && (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onView(pago)}
                    className="text-xs text-gray-600 hover:bg-gray-100"
                  >
                    <Eye className="w-3 h-3 mr-1" />
                    Ver
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onEdit(pago)}
                    className="text-xs text-indigo-600 hover:bg-indigo-50 ml-auto"
                  >
                    <Edit2 className="w-3 h-3 mr-1" />
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onDelete(pago.id)}
                    className="text-xs text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-3 h-3 mr-1" />
                    Eliminar
                  </Button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
