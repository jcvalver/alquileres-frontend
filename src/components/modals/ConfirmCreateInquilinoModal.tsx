interface ConfirmCreateModalProps {
  isOpen: boolean;
  pendingData: any;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmCreateInquilinoModal({
  isOpen,
  pendingData,
  saving,
  onConfirm,
  onCancel,
}: ConfirmCreateModalProps) {
  if (!isOpen || !pendingData) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          Confirmar creación de inquilino
        </h2>

        <div className="bg-gray-50 rounded-lg p-4 mb-6 text-sm space-y-2 max-h-64 overflow-y-auto">
          {/* Nombre */}
          <div className="flex justify-between">
            <span className="text-gray-600">Nombre:</span>
            <span className="font-medium text-gray-800">
              {pendingData.nombre}
            </span>
          </div>

          {/* Apellido */}
          {pendingData.apellido && (
            <div className="flex justify-between">
              <span className="text-gray-600">Apellido:</span>
              <span className="font-medium text-gray-800">
                {pendingData.apellido}
              </span>
            </div>
          )}

          {/* DNI */}
          <div className="flex justify-between pt-2 border-t border-gray-200">
            <span className="text-gray-600">DNI:</span>
            <span className="font-medium text-gray-800">{pendingData.dni}</span>
          </div>

          {/* Teléfono */}
          {pendingData.telefono && (
            <div className="flex justify-between">
              <span className="text-gray-600">Teléfono:</span>
              <span className="font-medium text-gray-800">
                {pendingData.telefono}
              </span>
            </div>
          )}

          {/* Correo */}
          {pendingData.correo && (
            <div className="flex justify-between">
              <span className="text-gray-600">Correo:</span>
              <span className="font-medium text-gray-800 truncate">
                {pendingData.correo}
              </span>
            </div>
          )}

          {/* Dirección */}
          {pendingData.direccion && (
            <div className="flex justify-between">
              <span className="text-gray-600">Dirección:</span>
              <span className="font-medium text-gray-800 truncate">
                {pendingData.direccion}
              </span>
            </div>
          )}
        </div>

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
            {saving ? "Creando..." : "Crear"}
          </button>
        </div>
      </div>
    </div>
  );
}
