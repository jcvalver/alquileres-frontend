import React from "react";
import { Button } from "../ui/button";
import { formatCurrencySol, formatDateDisplayLocal } from "../../lib/pagos-styles";
import { formatPeriodo } from "../../lib/pagos-utils";

interface Props {
  isOpen: boolean;
  saving: boolean;
  periodo?: string;
  fecha_pago?: string;
  monto_pagado?: number | string;
  estado?: string;
  tipo_pago?: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function PagoConfirmModal({
  isOpen,
  saving,
  periodo,
  fecha_pago,
  monto_pagado,
  estado,
  tipo_pago,
  onConfirm,
  onCancel,
}: Props) {
  if (!isOpen) return null;

  React.useEffect(() => {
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

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="border-b px-6 py-4">
          <h2 className="text-lg font-semibold">Confirmar Nuevo Pago</h2>
        </div>

        <div className="px-6 py-4 space-y-3">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500 text-xs font-semibold">Período</p>
              <p className="font-semibold text-gray-900 mt-1">{formatPeriodo(periodo)}</p>
            </div>
            <div>
              <p className="text-gray-500 text-xs font-semibold">Fecha Pago</p>
              <p className="font-semibold text-gray-900 mt-1">{formatDateDisplayLocal(fecha_pago)}</p>
            </div>
          </div>

          <div className="border-t pt-3">
            <p className="text-gray-500 text-xs font-semibold">Monto</p>
            <p className="font-semibold text-lg text-green-600 mt-1">
              {formatCurrencySol(monto_pagado)}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Se registrará como monto esperado y pagado
            </p>
          </div>

          {tipo_pago && (
            <div className="border-t pt-3">
              <p className="text-gray-500 text-xs font-semibold">Tipo Pago</p>
              <p className="font-semibold text-gray-900 mt-1">{tipo_pago}</p>
            </div>
          )}

          {estado && (
            <div className="border-t pt-3">
              <p className="text-gray-500 text-xs font-semibold">Estado</p>
              <p className="font-semibold text-gray-900 mt-1 capitalize">{estado}</p>
            </div>
          )}
        </div>

        <div className="border-t px-6 py-4 flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button
            onClick={onConfirm}
            disabled={saving}
            className="bg-primary text-white hover:bg-primary/90"
          >
            {saving ? "Creando..." : "Crear Pago"}
          </Button>
        </div>
      </div>
    </div>
  );
}
