import React from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "../ui/button";
import { formatPeriodo } from "../../lib/pagos-utils";

interface Props {
  isOpen: boolean;
  deleting: boolean;
  periodo?: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function PagoDeleteModal({
  isOpen,
  deleting,
  periodo,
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
      <div className="bg-white rounded-lg shadow-xl max-w-sm w-full">
        <div className="border-b px-6 py-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <h2 className="text-lg font-semibold">Eliminar Pago</h2>
        </div>

        <div className="px-6 py-4">
          <p className="text-gray-700">
            ¿Estás seguro que deseas eliminar el pago del período{" "}
            <span className="font-semibold">{formatPeriodo(periodo)}</span>?
          </p>
          <p className="mt-2 text-sm text-gray-600">
            Esta acción no se puede deshacer.
          </p>
        </div>

        <div className="border-t px-6 py-4 flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={deleting}
          >
            Cancelar
          </Button>
          <Button
            onClick={onConfirm}
            disabled={deleting}
            className="bg-red-600 text-white hover:bg-red-700"
          >
            {deleting ? "Eliminando..." : "Eliminar"}
          </Button>
        </div>
      </div>
    </div>
  );
}
