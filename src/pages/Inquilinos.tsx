import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";

// Services
import { inquilinosService } from "../services/inquilinosService";
import { propietariosService } from "../services/propietariosService";

// Hooks
import { useInquilinosForm } from "../hooks/useInquilinosForm";
import { useAuth } from "../contexts/AuthProvider";

// Components
import { InquilinoFormModal } from "../components/modals/InquilinoFormModal";
import { ConfirmCreateInquilinoModal } from "../components/modals/ConfirmCreateInquilinoModal";
import { DeleteConfirmInquilinoModal } from "../components/modals/DeleteConfirmInquilinoModal";
import { InquilinosTable } from "../components/InquilinosTable";

// Utilities
import { getErrorMessage } from "../lib/errors";

// Interfaces
interface Inquilino {
  id: string | number;
  nombre: string;
  apellido?: string | null;
  dni: string;
  telefono?: string | null;
  correo?: string | null;
  direccion?: string | null;
  usuario_id?: string | number | null;
  propietario_id?: string | number | null;
  activo?: boolean;
}

interface PropietarioOption {
  id: string | number;
  nombre: string;
  correo?: string | null;
}


// ============================================================================
// COMPONENT
// ============================================================================

export default function Inquilinos() {
  const { role: rol } = useAuth();
  const writeEnabled = (rol === "admin" || rol === "propietario") && !!rol;

  // ===========================================================================
  // GLOBAL STATE
  // ===========================================================================
  const [inquilinos, setInquilinos] = useState<Inquilino[]>([]);
  const [propietarios, setPropietarios] = useState<PropietarioOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Estado de confirmación de eliminación
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ===========================================================================
  // HOOKS
  // ===========================================================================
  const form = useInquilinosForm(rol || "");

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
   * Carga datos iniciales: inquilinos + propietarios
   */
  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const list = await inquilinosService.getAll();
      setInquilinos(Array.isArray(list) ? list : []);

      if (rol === "admin") {
        const propList = await propietariosService.getAll();
        setPropietarios(Array.isArray(propList) ? propList : []);
      } else {
        setPropietarios([]);
      }
    } catch (e: any) {
      const message = getErrorMessage(e, "No se pudieron cargar los inquilinos");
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
   * Abre modal para editar inquilino
   */
  const handleEdit = (inquilino: Inquilino) => {
    form.openEdit(inquilino);
  };

  /**
   * Abre diálogo de confirmación para eliminar
   */
  const handleDeleteClick = (inquilinoId: string) => {
    setConfirmId(inquilinoId);
  };

  /**
   * Confirma y elimina el inquilino
   */
  const handleDelete = async () => {
    if (!confirmId || deleting) return;
    setDeleting(true);
    try {
      await inquilinosService.remove(confirmId as any);
      // Actualizar lista localmente (optimistic update)
      setInquilinos((prev) => prev.filter((i) => String(i.id) !== confirmId));
      toast.success("Inquilino eliminado");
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
   * Maneja submit del formulario de inquilino
   */
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writeEnabled || form.saving) return;

    const result = await form.handleSubmit(e);

    // Si es UPDATE, actualizar lista localmente
    if (form.editingId) {
      if (result) {
        setInquilinos((prev) =>
          prev.map((i) =>
            String(i.id) === form.editingId
              ? { ...i, ...result }
              : i
          )
        );
      }
    }
  };

  /**
   * Confirma creación de inquilino
   */
  const handleConfirmCreate = async () => {
    if (!form.pendingSubmitData) return;
    const nuevoInquilino = await form.confirmSubmit();
    // Agregar nuevo inquilino a la lista (optimistic update)
    if (nuevoInquilino) {
      setInquilinos((prev) => [...prev, nuevoInquilino]);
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
          <h1 className="text-2xl font-bold text-gray-800">Inquilinos</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gestión de inquilinos registrados en el sistema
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

      {/* Table */}
      <InquilinosTable
        inquilinos={inquilinos}
        loading={loading}
        writeEnabled={writeEnabled}
        onEdit={handleEdit}
        onDelete={handleDeleteClick}
      />

      {/* Modales */}
      <InquilinoFormModal
        isOpen={form.modalOpen}
        isEditing={!!form.editingId}
        form={form.form}
        errors={form.errors}
        saving={form.saving}
        propietarios={propietarios}
        userRole={rol || ""}
        firstInputRef={form.firstInputRef as React.RefObject<HTMLInputElement>}
        onClose={form.closeModal}
        onChange={form.handleChange}
        onSubmit={handleFormSubmit}
      />

      <ConfirmCreateInquilinoModal
        isOpen={form.showConfirmCreate}
        pendingData={form.pendingSubmitData}
        saving={form.saving}
        onConfirm={handleConfirmCreate}
        onCancel={() => form.setShowConfirmCreate(false)}
      />

      <DeleteConfirmInquilinoModal
        isOpen={!!confirmId}
        deleting={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />
    </div>
  );
}
