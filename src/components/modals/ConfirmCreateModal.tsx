interface ConfirmCreateModalProps {
  isOpen: boolean;
  pendingData: any;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmCreateModal({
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
          Confirmar creación de usuario
        </h2>

        <div className="bg-gray-50 rounded-lg p-4 mb-6 text-sm space-y-2 max-h-64 overflow-y-auto">
          {/* Nombre */}
          <div className="flex justify-between">
            <span className="text-gray-600">Nombre:</span>
            <span className="font-medium text-gray-800">{pendingData.nombre}</span>
          </div>

          {/* Email */}
          <div className="flex justify-between">
            <span className="text-gray-600">Email:</span>
            <span className="font-medium text-gray-800 truncate">{pendingData.email}</span>
          </div>

          {/* Rol */}
          <div className="flex justify-between pt-2 border-t border-gray-200">
            <span className="text-gray-600">Rol:</span>
            <span
              className={`font-medium ${
                pendingData.rol === "admin"
                  ? "text-red-600"
                  : pendingData.rol === "propietario"
                    ? "text-blue-600"
                    : "text-green-600"
              }`}
            >
              {pendingData.rol?.charAt(0).toUpperCase() + pendingData.rol?.slice(1)}
            </span>
          </div>

          {/* Estado */}
          <div className="flex justify-between pt-2">
            <span className="text-gray-600">Estado:</span>
            <span
              className={`font-medium ${
                pendingData.activo ? "text-green-600" : "text-red-600"
              }`}
            >
              {pendingData.activo ? "Activo" : "Inactivo"}
            </span>
          </div>
        </div>

        <p className="text-sm text-gray-500 mb-6">¿Confirmas que todos los datos son correctos?</p>

        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={saving}
            className="px-4 py-2 text-sm rounded-lg border text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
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
