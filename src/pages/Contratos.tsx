import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";

// Services
import { contratosService } from "../services/contratosService";
import { departamentosService } from "../services/departamentosService";
import { inquilinosService } from "../services/inquilinosService";

// Hooks
import { useContratosForm } from "../hooks/useContratosForm";
import { useAuth } from "../contexts/AuthProvider";

// Components
import { ContratoFormModal } from "../components/modals/ContratoFormModal";
import { ConfirmCreateContratoModal } from "../components/modals/ConfirmCreateContratoModal";
import { DeleteConfirmContratoModal } from "../components/modals/DeleteConfirmContratoModal";
import { ContratosTable } from "../components/ContratosTable";

// Utilities
import { getErrorMessage } from "../lib/errors";

// Interfaces
interface Contrato {
  id: string | number;
  departamento_id: string | number;
  inquilino_id: string | number;
  fecha_inicio: string;
  fecha_fin?: string | null;
  monto_mensual: number | string;
  dia_vencimiento: number;
  estados_contrato?: { nombre?: string | null } | null;
  departamentos?: { nombre?: string | null } | null;
  inquilinos?: { nombre?: string | null; apellido?: string | null } | null;
}

interface DepartamentoOption {
  id: string | number;
  nombre: string;
  precio_mensual: number | string;
}

interface InquilinoOption {
  id: string | number;
  nombre: string;
  apellido?: string | null;
}

// ============================================================================
// COMPONENT
// ============================================================================

export default function Contratos() {
  const { role } = useAuth();
  const writeEnabled = role === "admin" || role === "propietario";

  // ===========================================================================
  // GLOBAL STATE
  // ===========================================================================
  const [contratos, setContratos] = useState<Contrato[]>([]);
  const [departamentos, setDepartamentos] = useState<DepartamentoOption[]>([]);
  const [inquilinos, setInquilinos] = useState<InquilinoOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Estado de confirmación de eliminación
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ===========================================================================
  // HOOKS
  // ===========================================================================
  const form = useContratosForm(departamentos, inquilinos);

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
   * Carga todos los contratos y referencias (departamentos, inquilinos)
   */
  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const cts = await contratosService.getAll();
      setContratos(Array.isArray(cts) ? cts : []);

      if (writeEnabled) {
        const [deps, inqs] = await Promise.all([
          departamentosService.getAll(),
          inquilinosService.getAll(),
        ]);
        setDepartamentos(Array.isArray(deps) ? deps : []);
        setInquilinos(Array.isArray(inqs) ? inqs : []);
      } else {
        setDepartamentos([]);
        setInquilinos([]);
      }
    } catch (e: any) {
      const message = getErrorMessage(e, "No se pudo cargar la información");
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
   * Abre modal para editar contrato
   */
  const handleEdit = (contrato: Contrato) => {
    form.openEdit(contrato);
  };

  /**
   * Abre diálogo de confirmación para eliminar
   */
  const handleDeleteClick = (contratoId: string) => {
    setConfirmId(contratoId);
  };

  /**
   * Confirma y elimina el contrato
   */
  const handleDelete = async () => {
    if (!confirmId || !writeEnabled || deleting) return;
    setDeleting(true);
    try {
      await contratosService.remove(BigInt(confirmId));
      // Actualizar lista localmente (optimistic update)
      setContratos((prev) => prev.filter((c) => String(c.id) !== confirmId));
      toast.success("Contrato eliminado");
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
   * Maneja submit del formulario de contrato
   */
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writeEnabled || form.saving) return;

    const result = await form.handleSubmit(e);

    // Si es UPDATE, recargar datos para reflejar cambios completos
    if (form.editingId && result) {
      await loadData();
    }
  };

  /**
   * Confirma creación de contrato
   */
  const handleConfirmCreate = async () => {
    if (!form.pendingSubmitData) return;
    const nuevoContrato = await form.confirmSubmit();
    // Agregar nuevo contrato a la lista (optimistic update)
    if (nuevoContrato) {
      setContratos((prev) => [...prev, nuevoContrato]);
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
          <h1 className="text-2xl font-bold text-gray-800">Contratos</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gestión de contratos de alquiler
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

      {/* Tabla de contratos */}
      <ContratosTable
        contratos={contratos}
        loading={loading}
        writeEnabled={writeEnabled}
        onEdit={handleEdit}
        onDelete={handleDeleteClick}
      />

      {/* Modales */}
      <ContratoFormModal
        isOpen={form.modalOpen}
        isEditing={!!form.editingId}
        form={form.form}
        errors={form.errors}
        saving={form.saving}
        departamentos={departamentos}
        inquilinos={inquilinos}
        firstInputRef={form.firstInputRef}
        onClose={form.closeModal}
        onChange={form.handleChange}
        onSubmit={handleFormSubmit}
      />

      <ConfirmCreateContratoModal
        isOpen={form.showConfirmCreate}
        pendingData={form.pendingSubmitData}
        saving={form.saving}
        onConfirm={handleConfirmCreate}
        onCancel={() => form.setShowConfirmCreate(false)}
      />

      <DeleteConfirmContratoModal
        isOpen={!!confirmId}
        deleting={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />
    </div>
  );
}
