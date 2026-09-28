interface Props {
  isOpen: boolean;
  deleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteConfirmContratoModal({
  isOpen,
  deleting,
  onConfirm,
  onCancel,
}: Props) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="bg-white rounded-lg shadow-lg w-full max-w-sm">
        <div className="p-6">
          <div className="flex gap-3 mb-4">
            <div className="text-2xl">⚠️</div>
            <div>
              <h2 className="text-lg font-semibold text-gray-800">Eliminar contrato</h2>
              <p className="text-sm text-gray-600 mt-1">
                Esta acción no se puede deshacer.
              </p>
            </div>
          </div>

          <p className="text-sm text-gray-600 mb-6">
            ¿Estás seguro de que deseas eliminar este contrato? Se eliminarán todos los datos asociados.
          </p>

          <div className="flex justify-end gap-3">
            <button
              onClick={onCancel}
              className="px-4 py-2 text-sm rounded-lg border text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={onConfirm}
              disabled={deleting}
              className="px-4 py-2 text-sm rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
            >
              {deleting ? "Eliminando..." : "Eliminar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
