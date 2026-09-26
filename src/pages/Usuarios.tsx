import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";

// Services
import { usuariosService } from "../services/usuariosService";
import { inquilinosService } from "../services/inquilinosService";
import { propietariosService } from "../services/propietariosService";

// Hooks
import { useUsuariosForm } from "../hooks/useUsuariosForm";
import { useChangePassword } from "../hooks/useChangePassword";

// Components
import { UsuarioFormModal } from "../components/modals/UsuarioFormModal";
import { ConfirmCreateModal } from "../components/modals/ConfirmCreateModal";
import { DeleteConfirmModal } from "../components/modals/DeleteConfirmModal";
import { ChangePasswordModal } from "../components/modals/ChangePasswordModal";
import { UsuariosTable } from "../components/UsuariosTable";

// Utilities
import { getErrorMessage } from "../lib/errors";

// Interfaces
interface Usuario {
  id: string | number;
  nombre: string;
  email: string;
  rol: string;
  activo?: boolean;
  creado_en?: string;
  inquilino_id?: string | number | null;
  propietario_id?: string | number | null;
}

interface PropietarioOption {
  id: string | number;
  nombre: string;
  apellido?: string | null;
  correo?: string | null;
  dni?: string;
  usuario_id?: string | number | null;
}


// ============================================================================
// COMPONENT
// ============================================================================

export default function Usuarios() {
  // ===========================================================================
  // GLOBAL STATE
  // ===========================================================================
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [inquilinosDisponibles, setInquilinosDisponibles] = useState<PropietarioOption[]>([]);
  const [propietarios, setPropietarios] = useState<PropietarioOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Estado de confirmación de eliminación
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ===========================================================================
  // HOOKS
  // ===========================================================================
  const form = useUsuariosForm(usuarios);
  const password = useChangePassword();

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
   * Previene layout shift por desaparición de scrollbar
   */
  useEffect(() => {
    const anyModalOpen =
      form.modalOpen || password.changePasswordOpen || !!confirmId || form.showConfirmCreate;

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
  }, [form.modalOpen, password.changePasswordOpen, confirmId, form.showConfirmCreate]);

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
   * Carga datos iniciales: usuarios + datos de referencia
   */
  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const list = await usuariosService.getAll();
      setUsuarios(Array.isArray(list) ? list : []);

      const inquilDisp = await inquilinosService.getDisponiblesConUsuarioId();
      setInquilinosDisponibles(Array.isArray(inquilDisp) ? inquilDisp : []);

      const propDisp = await propietariosService.getDisponiblesConUsuarioId();
      setPropietarios(Array.isArray(propDisp) ? propDisp : []);
    } catch (e: any) {
      const message = getErrorMessage(e, "Error al cargar usuarios");
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Carga solo datos de referencia (sin recargar tabla)
   */
  const loadRefData = async () => {
    try {
      const inquilDisp = await inquilinosService.getDisponiblesConUsuarioId();
      setInquilinosDisponibles(Array.isArray(inquilDisp) ? inquilDisp : []);

      const propDisp = await propietariosService.getDisponiblesConUsuarioId();
      setPropietarios(Array.isArray(propDisp) ? propDisp : []);
    } catch (e: any) {
      // No crítico, silenciar
    }
  };

  // ===========================================================================
  // HANDLERS - TABLA
  // ===========================================================================

  /**
   * Abre modal para editar usuario
   */
  const handleEdit = (usuario: Usuario) => {
    form.openEdit(usuario);
  };

  /**
   * Abre diálogo de confirmación para eliminar
   */
  const handleDeleteClick = (usuarioId: string) => {
    setConfirmId(usuarioId);
  };

  /**
   * Confirma y elimina el usuario
   */
  const handleDelete = async () => {
    if (!confirmId || deleting) return;
    setDeleting(true);
    try {
      await usuariosService.remove(confirmId as any);
      // Actualizar lista localmente (optimistic update)
      setUsuarios((prev) => prev.filter((u) => String(u.id) !== confirmId));
      toast.success("Usuario eliminado");
      setConfirmId(null);
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al eliminar"));
    } finally {
      setDeleting(false);
    }
  };

  /**
   * Abre modal para cambiar contraseña
   */
  const handleChangePasswordClick = (userId: string) => {
    password.openChangePassword(userId);
  };

  // ===========================================================================
  // HANDLERS - FORMULARIO
  // ===========================================================================

  /**
   * Maneja submit del formulario de usuario
   */
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.saving) return;

    const result = await form.handleSubmit(e);

    // Si es CREATE, esperar confirmación
    // Si es UPDATE, actualizar lista localmente
    if (!form.editingId) {
      // Es CREATE - form.handleSubmit ya mostró confirmación
      return;
    }

    // Es UPDATE - actualizar lista si fue exitoso
    if (result) {
      setUsuarios((prev) =>
        prev.map((u) =>
          String(u.id) === form.editingId
            ? { ...u, ...result }
            : u
        )
      );
    }
  };

  /**
   * Confirma creación de usuario
   */
  const handleConfirmCreate = async () => {
    if (!form.pendingSubmitData) return;
    const nuevoUsuario = await form.confirmSubmit(loadRefData);
    // Agregar nuevo usuario a la lista (optimistic update)
    if (nuevoUsuario) {
      setUsuarios((prev) => [...prev, nuevoUsuario]);
    }
  };

  /**
   * Maneja submit del formulario de cambio de contraseña
   */
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    await password.handleChangePassword(e);
  };

  // ===========================================================================
  // RENDER
  // ===========================================================================

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Usuarios</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gestión de usuarios del sistema
          </p>
        </div>
        <button
          onClick={form.openCreate}
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm hover:shadow transition-all"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
            <Plus size={14} />
          </span>
          Nuevo
        </button>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Table */}
      <UsuariosTable
        usuarios={usuarios}
        loading={loading}
        onEdit={handleEdit}
        onDelete={handleDeleteClick}
        onChangePassword={handleChangePasswordClick}
      />

      {/* Modales */}
      <UsuarioFormModal
        isOpen={form.modalOpen}
        isEditing={!!form.editingId}
        form={form.form}
        errors={form.errors}
        saving={form.saving}
        showPassword={form.showPassword}
        showConfirmPasswordCreate={form.showConfirmPasswordCreate}
        inquilinosDisponibles={inquilinosDisponibles}
        propietarios={propietarios}
        firstInputRef={form.firstInputRef as React.RefObject<HTMLInputElement>}
        onClose={form.closeModal}
        onChange={form.handleChange}
        onSubmit={handleFormSubmit}
        onTogglePassword={() => form.setShowPassword(!form.showPassword)}
        onToggleConfirmPassword={() =>
          form.setShowConfirmPasswordCreate(!form.showConfirmPasswordCreate)
        }
      />

      <ConfirmCreateModal
        isOpen={form.showConfirmCreate}
        pendingData={form.pendingSubmitData}
        saving={form.saving}
        onConfirm={handleConfirmCreate}
        onCancel={() => form.setShowConfirmCreate(false)}
      />

      <DeleteConfirmModal
        isOpen={!!confirmId}
        deleting={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmId(null)}
      />

      <ChangePasswordModal
        isOpen={password.changePasswordOpen}
        form={password.changePasswordForm}
        errors={password.changePasswordErrors}
        changing={password.changingPassword}
        showCurrentPassword={password.showCurrentPassword}
        showNewPassword={password.showNewPassword}
        showConfirmPassword={password.showConfirmPassword}
        onClose={password.closeChangePassword}
        onChange={password.handleChangePasswordChange}
        onSubmit={handlePasswordSubmit}
        onToggleCurrentPassword={() =>
          password.setShowCurrentPassword(!password.showCurrentPassword)
        }
        onToggleNewPassword={() =>
          password.setShowNewPassword(!password.showNewPassword)
        }
        onToggleConfirmPassword={() =>
          password.setShowConfirmPassword(!password.showConfirmPassword)
        }
      />
    </div>
  );
}
