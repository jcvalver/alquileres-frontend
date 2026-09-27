import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";

// Services
import { departamentosService } from "../services/departamentosService";
import { propietariosService } from "../services/propietariosService";

// Hooks
import { useDepartamentosForm } from "../hooks/useDepartamentosForm";
import { useAuth } from "../contexts/AuthProvider";

// Components
import { DepartamentoFormModal } from "../components/modals/DepartamentoFormModal";
import { ConfirmCreateDepartamentoModal } from "../components/modals/ConfirmCreateDepartamentoModal";
import { DeleteConfirmDepartamentoModal } from "../components/modals/DeleteConfirmDepartamentoModal";
import { DepartamentosTable } from "../components/DepartamentosTable";

// Utilities
import { getErrorMessage } from "../lib/errors";
import { formatMoney } from "../lib/departamento-styles";

// Interfaces
interface Departamento {
  id: string;
  nombre: string;
  direccion: string;
  descripcion: string;
  precio_mensual: number;
  tiene_contrato_activo?: boolean;
  propietario_id?: string;
  estado?: string;
  estados_departamento?: { nombre?: string | null } | null;
}

interface PropietarioOption {
  id: string | number;
  nombre: string;
}


// ============================================================================
// COMPONENT
// ============================================================================

export default function Departamentos() {
  const { role: rol } = useAuth();
  const writeEnabled = (rol === "admin" || rol === "propietario") && !!rol;

  // ===========================================================================
  // GLOBAL STATE
  // ===========================================================================
  const [departamentos, setDepartamentos] = useState<Departamento[]>([]);
  const [miDepartamento, setMiDepartamento] = useState<Departamento | null>(null);
  const [propietarios, setPropietarios] = useState<PropietarioOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Estado de confirmación de eliminación
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ===========================================================================
  // HOOKS
  // ===========================================================================
  const form = useDepartamentosForm(rol || "");

  // ===========================================================================
  // EFFECTS
  // ===========================================================================

  /**
   * Carga inicial de datos
   */
  useEffect(() => {
    if (rol === "inquilino") {
      void loadMiDepartamento();
    } else {
      void loadData();
    }
  }, [rol]);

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
   * Carga datos iniciales: departamentos + propietarios (si admin)
   */
  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const list = await departamentosService.getAll();
      setDepartamentos(Array.isArray(list) ? list : []);

      if (rol === "admin") {
        const propList = await propietariosService.getAll();
        setPropietarios(Array.isArray(propList) ? propList : []);
      } else {
        setPropietarios([]);
      }
    } catch (e: any) {
      const message = getErrorMessage(e, "No se pudieron cargar los departamentos");
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Carga el departamento actual del inquilino
   */
  const loadMiDepartamento = async () => {
    setLoading(true);
    setError("");
    try {
      const dep = await departamentosService.getMiActual();
      if (dep?.message) {
        setMiDepartamento(null);
        setError(dep.message);
      } else {
        setMiDepartamento(dep);
      }
    } catch (e: any) {
      const message = getErrorMessage(e, "No se pudo cargar tu departamento actual");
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
   * Abre modal para editar departamento
   */
  const handleEdit = (departamento: Departamento) => {
    form.openEdit(departamento);
  };

  /**
   * Abre diálogo de confirmación para eliminar
   */
  const handleDeleteClick = (depId: string) => {
    setConfirmId(depId);
  };

  /**
   * Confirma y elimina el departamento
   */
  const handleDelete = async () => {
    if (!confirmId || deleting) return;
    setDeleting(true);
    try {
      await departamentosService.remove(confirmId);
      // Actualizar lista localmente (optimistic update)
      setDepartamentos((prev) => prev.filter((d) => d.id !== confirmId));
      toast.success("Departamento eliminado");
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
   * Maneja submit del formulario de departamento
   */
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writeEnabled || form.saving) return;

    const result = await form.handleSubmit(e);

    // Si es UPDATE, actualizar lista localmente
    if (form.editingId) {
      if (result) {
        setDepartamentos((prev) =>
          prev.map((d) =>
            d.id === form.editingId
              ? { ...d, ...result }
              : d
          )
        );
      }
    }
  };

  /**
   * Confirma creación de departamento
   */
  const handleConfirmCreate = async () => {
    if (!form.pendingSubmitData) return;
    const nuevoDepto = await form.confirmSubmit();
    // Agregar nuevo departamento a la lista (optimistic update)
    if (nuevoDepto) {
      setDepartamentos((prev) => [...prev, nuevoDepto]);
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
          <h1 className="text-2xl font-bold text-gray-800">Departamentos</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gestión de departamentos registrados en el sistema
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

      {/* Vista inquilino: Departamento actual */}
      {rol === "inquilino" ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          {miDepartamento ? (
            <div className="space-y-4">
              <h2 className="font-semibold text-gray-700 text-lg">{miDepartamento.nombre}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-400 uppercase text-xs tracking-wide mb-0.5">Dirección</p>
                  <p className="text-gray-800">{miDepartamento.direccion}</p>
                </div>
                <div>
                  <p className="text-gray-400 uppercase text-xs tracking-wide mb-0.5">Descripción</p>
                  <p className="text-gray-800">{miDepartamento.descripcion}</p>
                </div>
                <div>
                  <p className="text-gray-400 uppercase text-xs tracking-wide mb-0.5">Precio mensual</p>
                  <p className="text-gray-800 font-semibold">{formatMoney(miDepartamento.precio_mensual)}</p>
                </div>
                <div>
                  <p className="text-gray-400 uppercase text-xs tracking-wide mb-0.5">Contrato</p>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${
                      miDepartamento.tiene_contrato_activo ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    }`}
                  >
                    {miDepartamento.tiene_contrato_activo ? "Activo" : "Sin contrato activo"}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No hay departamento actual para mostrar.</p>
          )}
        </div>
      ) : (
        /* Admin/propietario: Tabla de departamentos */
        <DepartamentosTable
          departamentos={departamentos}
          loading={loading}
          writeEnabled={writeEnabled}
          onEdit={handleEdit}
          onDelete={handleDeleteClick}
        />
      )}

      {/* Modales */}
      <DepartamentoFormModal
        isOpen={form.modalOpen}
        isEditing={!!form.editingId}
        form={form.form as any}
        errors={form.errors as any}
        saving={form.saving}
        propietarios={propietarios}
        userRole={rol || ""}
        firstInputRef={form.firstInputRef as React.RefObject<HTMLInputElement>}
        onClose={form.closeModal}
        onChange={form.handleChange}
        onSubmit={handleFormSubmit}
      />

      <ConfirmCreateDepartamentoModal
        isOpen={form.showConfirmCreate}
        pendingData={form.pendingSubmitData}
        saving={form.saving}
        onConfirm={handleConfirmCreate}
        onCancel={() => form.setShowConfirmCreate(false)}
      />

      <DeleteConfirmDepartamentoModal
        isOpen={!!confirmId}
        deleting={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />
    </div>
  );
}
