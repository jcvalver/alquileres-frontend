import { formatMoney } from "../../lib/departamento-styles";

interface Props {
  isOpen: boolean;
  pendingData: any;
  saving: boolean;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function ConfirmCreateDepartamentoModal({
  isOpen,
  pendingData,
  saving,
  onConfirm,
  onCancel,
}: Props) {
  if (!isOpen || !pendingData) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6 z-10">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          Confirmar creación de departamento
        </h2>

        <div className="bg-gray-50 rounded-lg p-4 mb-6 text-sm space-y-2 max-h-64 overflow-y-auto">
          <div className="flex justify-between">
            <span className="text-gray-600">Nombre:</span>
            <span className="font-medium text-gray-800">{pendingData.nombre}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-600">Dirección:</span>
            <span className="font-medium text-gray-800 text-right">{pendingData.direccion}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-600">Descripción:</span>
            <span className="font-medium text-gray-800 text-right">{pendingData.descripcion || "—"}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-600">Precio/mes:</span>
            <span className="font-medium text-gray-800">{formatMoney(pendingData.precio_mensual)}</span>
          </div>

          {pendingData.propietario_name && (
            <div className="flex justify-between">
              <span className="text-gray-600">Propietario:</span>
              <span className="font-medium text-gray-800">{pendingData.propietario_name}</span>
            </div>
          )}

          <div className="flex justify-between pt-2 border-t border-gray-200">
            <span className="text-gray-600">Estado:</span>
            <span className="font-medium text-gray-800">
              {pendingData.estado?.charAt(0).toUpperCase() + pendingData.estado?.slice(1)}
            </span>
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
  );
}
