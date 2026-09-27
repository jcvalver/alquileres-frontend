import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";

// Services
import { propietariosService } from "../services/propietariosService";

// Hooks
import { usePropietariosForm } from "../hooks/usePropietariosForm";
import { useAuth } from "../contexts/AuthProvider";

// Components
import { PropietarioFormModal } from "../components/modals/PropietarioFormModal";
import { ConfirmCreatePropietarioModal } from "../components/modals/ConfirmCreatePropietarioModal";
import { DeleteConfirmPropietarioModal } from "../components/modals/DeleteConfirmPropietarioModal";
import { PropietariosTable } from "../components/PropietariosTable";

// Utilities
import { getErrorMessage } from "../lib/errors";

// Interfaces
interface Propietario {
  id: string | number;
  nombre: string;
  dni?: string | null;
  telefono?: string | null;
  correo?: string | null;
  activo?: boolean;
  usuario_id?: string | number | null;
}


// ============================================================================
// COMPONENT
// ============================================================================

export default function Propietarios() {
  const { role } = useAuth();
  const writeEnabled = role === "admin";

  // ===========================================================================
  // GLOBAL STATE
  // ===========================================================================
  const [propietarios, setPropietarios] = useState<Propietario[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Estado de confirmación de eliminación
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ===========================================================================
  // HOOKS
  // ===========================================================================
  const form = usePropietariosForm();

  // ===========================================================================
  // EFFECTS
  // ===========================================================================

  /**
   * Carga inicial de datos
   */
  useEffect(() => {
    void loadData();
  }, []);

  /**
   * Controlar scroll del body cuando hay modales abiertos
   */
  useEffect(() => {
    const anyModalOpen = form.modalOpen || !!confirmId || form.showConfirmCreate;

    if (anyModalOpen) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
    } else {
      document.body.style.overflow = "auto";
      document.body.style.paddingRight = "0px";
    }

    return () => {
      document.body.style.overflow = "auto";
      document.body.style.paddingRight = "0px";
    };
  }, [form.modalOpen, confirmId, form.showConfirmCreate]);

  /**
   * Manejar tecla ESC para cerrar modales
   */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (confirmId) setConfirmId(null);
        else if (form.showConfirmCreate) form.setShowConfirmCreate(false);
        else if (form.modalOpen) form.closeModal();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [form.modalOpen, confirmId, form.showConfirmCreate, form.setShowConfirmCreate, form.closeModal]);

  // ===========================================================================
  // DATA LOADERS
  // ===========================================================================

  /**
   * Carga todos los propietarios
   */
  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const list = await propietariosService.getAll();
      setPropietarios(Array.isArray(list) ? list : []);
    } catch (e: any) {
      const message = getErrorMessage(e, "No se pudieron cargar los propietarios");
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  // ===========================================================================
  // HANDLERS - TABLA
  // ===========================================================================

  /**
   * Abre modal para editar propietario
   */
  const handleEdit = (propietario: Propietario) => {
    form.openEdit(propietario);
  };

  /**
   * Abre diálogo de confirmación para eliminar
   */
  const handleDeleteClick = (propId: string) => {
    setConfirmId(propId);
  };

  /**
   * Confirma y elimina el propietario
   */
  const handleDelete = async () => {
    if (!confirmId || !writeEnabled || deleting) return;
    setDeleting(true);
    try {
      await propietariosService.remove(confirmId);
      // Actualizar lista localmente (optimistic update)
      setPropietarios((prev) => prev.filter((p) => p.id !== confirmId));
      toast.success("Propietario eliminado");
      setConfirmId(null);
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al eliminar"));
    } finally {
      setDeleting(false);
    }
  };

  // ===========================================================================
  // HANDLERS - FORMULARIO
  // ===========================================================================

  /**
   * Maneja submit del formulario de propietario
   */
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writeEnabled || form.saving) return;

    const result = await form.handleSubmit(e);

    // Si es UPDATE, actualizar lista localmente
    if (form.editingId) {
      if (result) {
        setPropietarios((prev) =>
          prev.map((p) =>
            p.id === form.editingId
              ? { ...p, ...result }
              : p
          )
        );
      }
    }
  };

  /**
   * Confirma creación de propietario
   */
  const handleConfirmCreate = async () => {
    if (!form.pendingSubmitData) return;
    const nuevoPropio = await form.confirmSubmit();
    // Agregar nuevo propietario a la lista (optimistic update)
    if (nuevoPropio) {
      setPropietarios((prev) => [...prev, nuevoPropio]);
    }
  };

  // ===========================================================================
  // RENDER
  // ===========================================================================

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Propietarios</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gestión de propietarios registrados en el sistema
          </p>
        </div>
        {writeEnabled && (
          <button
            onClick={form.openCreate}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm hover:shadow transition-all"
          >
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
              <Plus size={14} />
            </span>
            Nuevo
          </button>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Tabla de propietarios */}
      <PropietariosTable
        propietarios={propietarios}
        loading={loading}
        writeEnabled={writeEnabled}
        onEdit={handleEdit}
        onDelete={handleDeleteClick}
      />

      {/* Modales */}
      <PropietarioFormModal
        isOpen={form.modalOpen}
        isEditing={!!form.editingId}
        form={form.form}
        errors={form.errors}
        saving={form.saving}
        firstInputRef={form.firstInputRef}
        onClose={form.closeModal}
        onChange={form.handleChange}
        onSubmit={handleFormSubmit}
      />

      <ConfirmCreatePropietarioModal
        isOpen={form.showConfirmCreate}
        pendingData={form.pendingSubmitData}
        saving={form.saving}
        onConfirm={handleConfirmCreate}
        onCancel={() => form.setShowConfirmCreate(false)}
      />

      <DeleteConfirmPropietarioModal
        isOpen={!!confirmId}
        deleting={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />
    </div>
  );
}
