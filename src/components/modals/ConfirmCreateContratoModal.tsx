import { formatDate, formatMoney } from "../../lib/contrato-styles";

interface Props {
  isOpen: boolean;
  pendingData: any | null;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmCreateContratoModal({
  isOpen,
  pendingData,
  saving,
  onConfirm,
  onCancel,
}: Props) {
  if (!isOpen || !pendingData) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="bg-white rounded-lg shadow-lg w-full max-w-md">
        <div className="p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Confirmar creación de contrato</h2>

          <div className="bg-gray-50 rounded-lg p-4 mb-6 text-sm space-y-2 max-h-64 overflow-y-auto">
            <div className="flex justify-between">
              <span className="text-gray-600">Departamento:</span>
              <span className="font-medium text-gray-800 text-right">{pendingData.departamento_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Inquilino:</span>
              <span className="font-medium text-gray-800 text-right">{pendingData.inquilino_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Inicio:</span>
              <span className="font-medium text-gray-800">{formatDate(pendingData.fecha_inicio)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Fin:</span>
              <span className="font-medium text-gray-800">{formatDate(pendingData.fecha_fin)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Precio/mes:</span>
              <span className="font-medium text-gray-800">{formatMoney(pendingData.monto_mensual)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Vence día:</span>
              <span className="font-medium text-gray-800">{pendingData.dia_vencimiento}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-gray-200">
              <span className="text-gray-600">Estado:</span>
              <span className="font-medium text-gray-800 capitalize">{pendingData.estado}</span>
            </div>
          </div>

          <p className="text-sm text-gray-500 mb-6">¿Confirmas que todos los datos son correctos?</p>

          <div className="flex justify-end gap-3">
            <button
              onClick={onCancel}
              className="px-4 py-2 text-sm rounded-lg border text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={onConfirm}
              disabled={saving}
              className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {saving ? "Guardando..." : "Confirmar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
