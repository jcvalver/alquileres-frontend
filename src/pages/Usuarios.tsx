import { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, Trash2, UserRound, Eye, EyeOff, Key } from "lucide-react";
import toast from "react-hot-toast";
import { usuariosService } from "../services/usuariosService";
import { inquilinosService } from "../services/inquilinosService";
import { propietariosService } from "../services/propietariosService";
import { getRole } from "../lib/auth";
import { getErrorMessage } from "../lib/errors";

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

const EMPTY_FORM = {
  nombre: "",
  email: "",
  password: "",
  confirm_password: "",
  rol: "propietario",
  inquilino_id: "",
  propietario_id: "",
  activo: true,
};

type FormErrors = Partial<Record<keyof typeof EMPTY_FORM, string>>;

export default function Usuarios() {
  const rol = getRole();

  if (rol !== "admin") return <Navigate to="/" replace />;

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [inquilinosDisponibles, setInquilinosDisponibles] = useState<PropietarioOption[]>([]);
  const [propietarios, setPropietarios] = useState<PropietarioOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const firstInputRef = useRef<HTMLInputElement>(null);

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [showConfirmCreate, setShowConfirmCreate] = useState(false);
  const [pendingSubmitData, setPendingSubmitData] = useState<any>(null);

  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [changePasswordId, setChangePasswordId] = useState<string | null>(null);
  const [changePasswordForm, setChangePasswordForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [changePasswordErrors, setChangePasswordErrors] = useState<{
    current_password?: string;
    new_password?: string;
    confirm_password?: string;
  }>({});
  const [changingPassword, setChangingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPasswordCreate, setShowConfirmPasswordCreate] = useState(false);

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (modalOpen) {
      setTimeout(() => firstInputRef.current?.focus(), 50);
    }
  }, [modalOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (confirmId) setConfirmId(null);
        else if (showConfirmCreate) setShowConfirmCreate(false);
        else if (modalOpen) closeModal();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [modalOpen, confirmId, showConfirmCreate]);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const list = await usuariosService.getAll();
      setUsuarios(Array.isArray(list) ? list : []);

      // Cargar inquilinos disponibles (con usuario_id incluido para filtrar)
      const inquilDisp = await inquilinosService.getDisponiblesConUsuarioId();
      setInquilinosDisponibles(Array.isArray(inquilDisp) ? inquilDisp : []);

      // Cargar propietarios disponibles (con usuario_id incluido para filtrar)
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

  const openCreate = () => {
    setForm({ ...EMPTY_FORM });
    setErrors({});
    setEditingId(null);
    setModalOpen(true);
  };

  const openEdit = (usuario: Usuario) => {
    setForm({
      nombre: usuario.nombre || "",
      email: usuario.email || "",
      password: "",
      confirm_password: "",
      rol: usuario.rol?.toLowerCase() || "propietario",
      inquilino_id: usuario.inquilino_id ? String(usuario.inquilino_id) : "",
      propietario_id: usuario.propietario_id ? String(usuario.propietario_id) : "",
      activo: usuario.activo !== undefined ? usuario.activo : true,
    });
    setErrors({});
    setEditingId(String(usuario.id));
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setErrors({});
    setShowPassword(false);
    setShowConfirmPasswordCreate(false);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target as any;
    const fieldValue = type === "checkbox" ? (e.target as HTMLInputElement).checked : value;
    
    setForm({ ...form, [name]: fieldValue });
    
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const validateForm = () => {
    const nextErrors: FormErrors = {};

    if (!form.nombre.trim()) nextErrors.nombre = "El nombre es obligatorio";
    else if (form.nombre.trim().length > 50) nextErrors.nombre = "Máximo 50 caracteres";
    else if (!editingId && usuarios.some(u => u.nombre.toLowerCase() === form.nombre.trim().toLowerCase())) {
      nextErrors.nombre = "Este nombre de usuario ya está registrado";
    }

    if (!form.email.trim()) nextErrors.email = "El email es obligatorio";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = "Email inválido";
    else if (!editingId && usuarios.some(u => u.email.toLowerCase() === form.email.trim().toLowerCase())) {
      nextErrors.email = "Este email ya está registrado";
    } else if (editingId && usuarios.some(u => String(u.id) !== editingId && u.email.toLowerCase() === form.email.trim().toLowerCase())) {
      nextErrors.email = "Este email ya está registrado";
    }

    if (!editingId && !form.password) {
      nextErrors.password = "La contraseña es obligatoria";
    } else if (form.password) {
      if (form.password.length < 6) {
        nextErrors.password = "Mínimo 6 caracteres";
      } else if (form.password.length > 30) {
        nextErrors.password = "Máximo 30 caracteres";
      } else if (!/[A-Z]/.test(form.password)) {
        nextErrors.password = "Debe contener al menos una mayúscula";
      } else if (!/[a-z]/.test(form.password)) {
        nextErrors.password = "Debe contener al menos una minúscula";
      } else if (!/\d/.test(form.password)) {
        nextErrors.password = "Debe contener al menos un número";
      } else if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(form.password)) {
        nextErrors.password = "Debe contener al menos un carácter especial (!@#$%^&* etc)";
      }
    }

    if (!editingId && !form.confirm_password) {
      nextErrors.confirm_password = "Debe confirmar la contraseña";
    } else if (!editingId && form.confirm_password !== form.password) {
      nextErrors.confirm_password = "Las contraseñas no coinciden";
    }

    // En CREATE, requiere vinculo. En EDIT, solo si acaba de cambiar el rol
    if (form.rol === "inquilino" && !form.inquilino_id) {
      if (!editingId) {
        nextErrors.inquilino_id = "Debes seleccionar un inquilino";
      } else {
        // En EDIT, verificar si el rol cambió
        const usuarioActual = usuarios.find(u => String(u.id) === editingId);
        if (usuarioActual?.rol?.toLowerCase() !== "inquilino") {
          nextErrors.inquilino_id = "Debes seleccionar un inquilino para este rol";
        }
      }
    }

    if (form.rol === "propietario" && !form.propietario_id) {
      if (!editingId) {
        nextErrors.propietario_id = "Debes seleccionar un propietario";
      } else {
        // En EDIT, verificar si el rol cambió
        const usuarioActual = usuarios.find(u => String(u.id) === editingId);
        if (usuarioActual?.rol?.toLowerCase() !== "propietario") {
          nextErrors.propietario_id = "Debes seleccionar un propietario para este rol";
        }
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!validateForm()) {
      toast.error("Revisa los campos marcados");
      return;
    }

    const payload: any = {
      nombre: form.nombre,
      email: form.email,
      rol: form.rol,
      activo: form.activo,
    };

    // Solo agregar password en CREATE
    if (!editingId && form.password) {
      payload.password = form.password;
    }

    if (form.rol === "inquilino" && !editingId) {
      payload.inquilino_id = form.inquilino_id;
    }

    if (form.rol === "propietario" && !editingId) {
      payload.propietario_id = form.propietario_id;
    }

    // Si es CREATE, mostrar confirmación
    if (!editingId) {
      setPendingSubmitData(payload);
      setShowConfirmCreate(true);
      return;
    }

    // Si es UPDATE, enviar directamente
    setSaving(true);
    try {
      await usuariosService.update(editingId as any, payload);
      toast.success("Usuario actualizado");
      closeModal();
      await loadData();
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al guardar"));
    } finally {
      setSaving(false);
    }
  };

  const confirmSubmit = async () => {
    if (!pendingSubmitData) return;
    setSaving(true);
    try {
      await usuariosService.create(pendingSubmitData);
      toast.success("Usuario registrado");
      closeModal();
      setShowConfirmCreate(false);
      setPendingSubmitData(null);
      await loadData();
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al guardar"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmId || deleting) return;
    setDeleting(true);
    try {
      await usuariosService.remove(confirmId as any);
      toast.success("Usuario eliminado");
      setConfirmId(null);
      await loadData();
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al eliminar"));
    } finally {
      setDeleting(false);
    }
  };

  const openChangePassword = (userId: string) => {
    setChangePasswordId(userId);
    setChangePasswordForm({ current_password: "", new_password: "", confirm_password: "" });
    setChangePasswordErrors({});
    setChangePasswordOpen(true);
  };

  const closeChangePassword = () => {
    setChangePasswordOpen(false);
    setChangePasswordId(null);
    setChangePasswordForm({ current_password: "", new_password: "", confirm_password: "" });
    setChangePasswordErrors({});
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  const handleChangePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setChangePasswordForm({ ...changePasswordForm, [name]: value });
    if (changePasswordErrors[name as keyof typeof changePasswordErrors]) {
      setChangePasswordErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const validateChangePassword = () => {
    const nextErrors: typeof changePasswordErrors = {};

    if (!changePasswordForm.current_password) {
      nextErrors.current_password = "La contraseña actual es requerida";
    } else if (changePasswordForm.current_password.length > 30) {
      nextErrors.current_password = "Máximo 30 caracteres";
    }

    if (!changePasswordForm.new_password) {
      nextErrors.new_password = "La nueva contraseña es requerida";
    } else if (changePasswordForm.new_password.length < 6) {
      nextErrors.new_password = "Mínimo 6 caracteres";
    } else if (changePasswordForm.new_password.length > 30) {
      nextErrors.new_password = "Máximo 30 caracteres";
    } else if (changePasswordForm.new_password.trim() === changePasswordForm.current_password.trim()) {
      nextErrors.new_password = "La nueva contraseña debe ser diferente de la actual";
    }

    if (!changePasswordForm.confirm_password) {
      nextErrors.confirm_password = "Debe confirmar la nueva contraseña";
    } else if (changePasswordForm.confirm_password.length > 30) {
      nextErrors.confirm_password = "Máximo 30 caracteres";
    } else if (changePasswordForm.confirm_password !== changePasswordForm.new_password) {
      nextErrors.confirm_password = "Las contraseñas no coinciden";
    }

    setChangePasswordErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changingPassword || !changePasswordId) return;
    if (!validateChangePassword()) {
      toast.error("Revisa los campos marcados");
      return;
    }

    // Confirmation dialog
    const confirmed = window.confirm(
      "¿Estás seguro de que deseas cambiar la contraseña?\n\nEsta acción no se puede deshacer."
    );
    if (!confirmed) return;

    setChangingPassword(true);
    try {
      await usuariosService.update(changePasswordId as any, {
        password: changePasswordForm.new_password,
      });
      toast.success("Contraseña actualizada exitosamente");
      closeChangePassword();
      await loadData();
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al cambiar contraseña"));
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-6xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Usuarios</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gestión de usuarios del sistema
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm hover:shadow transition-all"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
            <Plus size={14} />
          </span>
          Nuevo
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-md border border-gray-200 ring-1 ring-gray-100">
        {loading ? (
          <p className="text-sm text-gray-400 p-6">Cargando usuarios...</p>
        ) : usuarios.length === 0 ? (
          <p className="text-sm text-gray-400 p-6">No hay usuarios registrados.</p>
        ) : (
          <>
            {/* Desktop/tablet */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm min-w-[900px]">
                <thead className="bg-slate-100 text-slate-600 uppercase text-xs border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-center w-10">#</th>
                    <th className="px-4 py-3 text-left">Nombre</th>
                    <th className="px-4 py-3 text-left">Email</th>
                    <th className="px-4 py-3 text-center">Rol</th>
                    <th className="px-4 py-3 text-center">Estado</th>
                    <th className="px-4 py-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usuarios.map((u, idx) => (
                    <tr key={u.id} className="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/60 transition-colors">
                      <td className="px-4 py-3 text-center text-slate-400">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800 flex items-center gap-2">
                          <UserRound size={15} className="text-slate-400" />
                          {u.nombre}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-xs font-semibold px-2 py-1 rounded ${
                          u.rol === "admin" ? "bg-red-50 text-red-700" :
                          u.rol === "propietario" ? "bg-blue-50 text-blue-700" :
                          "bg-green-50 text-green-700"
                        }`}>
                          {u.rol?.charAt(0).toUpperCase() + u.rol?.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-xs font-semibold px-2 py-1 rounded ${u.activo ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
                          {u.activo ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex justify-center gap-1">
                          <button
                            onClick={() => openEdit(u)}
                            title="Editar usuario"
                            className="p-1.5 rounded-md text-indigo-600 hover:bg-indigo-50 transition-colors"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => openChangePassword(String(u.id))}
                            title="Cambiar contraseña"
                            className="p-1.5 rounded-md text-amber-600 hover:bg-amber-50 transition-colors"
                          >
                            <Key size={15} />
                          </button>
                          <button
                            onClick={() => setConfirmId(String(u.id))}
                            title="Eliminar usuario"
                            className="p-1.5 rounded-md text-red-500 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile: cards */}
            <div className="sm:hidden p-4 space-y-3">
              {usuarios.map((u) => (
                <div key={u.id} className="bg-white border rounded-lg p-3 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-slate-800">{u.nombre}</div>
                      <div className="text-xs text-slate-600 mt-1">{u.email}</div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className={`text-xs font-semibold px-2 py-1 rounded ${
                          u.rol === "admin" ? "bg-red-50 text-red-700" :
                          u.rol === "propietario" ? "bg-blue-50 text-blue-700" :
                          "bg-green-50 text-green-700"
                        }`}>
                          {u.rol?.charAt(0).toUpperCase() + u.rol?.slice(1)}
                        </span>
                        <span className={`text-xs font-semibold px-2 py-1 rounded ${u.activo ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
                          {u.activo ? "Activo" : "Inactivo"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-end gap-2">
                    <button onClick={() => openEdit(u)} className="px-3 py-1 rounded bg-indigo-50 text-indigo-700 text-sm">Editar</button>
                    <button onClick={() => openChangePassword(String(u.id))} className="px-3 py-1 rounded bg-amber-50 text-amber-700 text-sm">Contraseña</button>
                    <button onClick={() => setConfirmId(String(u.id))} className="px-3 py-1 rounded bg-red-50 text-red-600 text-sm">Eliminar</button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
          >
            <div className="absolute inset-0 bg-black/40" />
            <motion.div
              className="relative bg-white rounded-lg shadow-lg w-full max-w-lg p-6 z-10 max-h-[90vh] overflow-y-auto"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.18 }}
            >
              <h2 className="text-lg font-semibold text-gray-800 mb-4">
                {editingId ? "Editar usuario" : "Nuevo usuario"}
              </h2>

              <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Nombre</label>
                  <input
                    ref={firstInputRef}
                    name="nombre"
                    type="text"
                    value={form.nombre}
                    onChange={handleChange}
                    maxLength={100}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  />
                  {errors.nombre && <p className="mt-1 text-xs text-red-600">{errors.nombre}</p>}
                </div>

                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Email</label>
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    maxLength={120}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  />
                  {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                </div>

                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Rol</label>
                  <select
                    name="rol"
                    value={form.rol}
                    onChange={handleChange}
                    disabled={!!editingId}
                    className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                      editingId ? "bg-gray-100 text-gray-500 cursor-not-allowed" : ""
                    }`}
                  >
                    <option value="admin">Admin</option>
                    <option value="propietario">Propietario</option>
                    <option value="inquilino">Inquilino</option>
                  </select>
                  {editingId && (
                    <p className="text-xs text-gray-500 mt-1">
                      ℹ️ El rol no se puede cambiar una vez creado el usuario
                    </p>
                  )}
                </div>

                {form.rol === "inquilino" && (
                  <div>
                    <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Vincular Inquilino</label>
                    {!editingId && inquilinosDisponibles.filter(i => !i.usuario_id).length === 0 ? (
                      <>
                        <select
                          name="inquilino_id"
                          value={form.inquilino_id}
                          onChange={handleChange}
                          disabled
                          className="w-full border rounded-lg px-3 py-2 text-sm bg-gray-100 text-gray-500 cursor-not-allowed focus:outline-none"
                        >
                          <option value="">No hay inquilinos disponibles</option>
                        </select>
                        <p className="text-xs text-amber-600 mt-1">
                          ⚠️ Todos los inquilinos existentes ya están vinculados. Crea uno nuevo en el módulo de Inquilinos.
                        </p>
                      </>
                    ) : (
                      <>
                        <select
                          name="inquilino_id"
                          value={form.inquilino_id}
                          onChange={handleChange}
                          disabled={!!editingId}
                          className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                            editingId ? "bg-gray-100 text-gray-500 cursor-not-allowed" : ""
                          }`}
                        >
                          <option value="">Selecciona un inquilino...</option>
                          {inquilinosDisponibles.map((i) => (
                            // En CREATE: mostrar solo sin usuario_id. En EDIT: mostrar todos
                            (!editingId && !i.usuario_id || editingId) && (
                              <option key={i.id} value={String(i.id)}>
                                {i.nombre}{i.correo ? ` - ${i.correo}` : ""}
                              </option>
                            )
                          ))}
                        </select>
                        {editingId && (
                          <p className="text-xs text-gray-500 mt-1">
                            ℹ️ La vinculación no se puede cambiar una vez creado el usuario
                          </p>
                        )}
                      </>
                    )}
                    {errors.inquilino_id && <p className="mt-1 text-xs text-red-600">{errors.inquilino_id}</p>}
                  </div>
                )}

                {form.rol === "propietario" && (
                  <div>
                    <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Vincular Propietario</label>
                    {!editingId && propietarios.filter(p => !p.usuario_id).length === 0 ? (
                      <>
                        <select
                          name="propietario_id"
                          value={form.propietario_id}
                          onChange={handleChange}
                          disabled
                          className="w-full border rounded-lg px-3 py-2 text-sm bg-gray-100 text-gray-500 cursor-not-allowed focus:outline-none"
                        >
                          <option value="">No hay propietarios disponibles</option>
                        </select>
                        <p className="text-xs text-amber-600 mt-1">
                          ⚠️ Todos los propietarios existentes ya están vinculados. Crea uno nuevo en el módulo de Propietarios.
                        </p>
                      </>
                    ) : (
                      <>
                        <select
                          name="propietario_id"
                          value={form.propietario_id}
                          onChange={handleChange}
                          disabled={!!editingId}
                          className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                            editingId ? "bg-gray-100 text-gray-500 cursor-not-allowed" : ""
                          }`}
                        >
                          <option value="">Selecciona un propietario...</option>
                          {propietarios.map((p) => (
                            // En CREATE: mostrar solo sin usuario_id. En EDIT: mostrar todos
                            (!editingId && !p.usuario_id || editingId) && (
                              <option key={p.id} value={String(p.id)}>
                                {p.nombre}{p.correo ? ` - ${p.correo}` : ""}
                              </option>
                            )
                          ))}
                        </select>
                        {editingId && (
                          <p className="text-xs text-gray-500 mt-1">
                            ℹ️ La vinculación no se puede cambiar una vez creado el usuario
                          </p>
                        )}
                      </>
                    )}
                    {errors.propietario_id && <p className="mt-1 text-xs text-red-600">{errors.propietario_id}</p>}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="activo"
                    name="activo"
                    checked={form.activo}
                    onChange={handleChange}
                    className="w-4 h-4 rounded border-gray-300"
                  />
                  <label htmlFor="activo" className="text-sm text-gray-700">Activo</label>
                </div>

                {!editingId && (
                  <>
                    <div>
                      <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                        Contraseña
                      </label>
                      <div className="relative">
                        <input
                          name="password"
                          type={showPassword ? "text" : "password"}
                          value={form.password}
                          onChange={handleChange}
                          maxLength={30}
                          placeholder="Mayús, minús, número y carácter especial"
                          className="w-full border rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
                    </div>

                    <div>
                      <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">
                        Confirmar Contraseña
                      </label>
                      <div className="relative">
                        <input
                          name="confirm_password"
                          type={showConfirmPasswordCreate ? "text" : "password"}
                          value={form.confirm_password}
                          onChange={handleChange}
                          maxLength={30}
                          className="w-full border rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPasswordCreate(!showConfirmPasswordCreate)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        >
                          {showConfirmPasswordCreate ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      {errors.confirm_password && <p className="mt-1 text-xs text-red-600">{errors.confirm_password}</p>}
                    </div>
                  </>
                )}

                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 text-sm rounded-lg border text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                  >
                    {saving ? "Guardando..." : editingId ? "Actualizar" : "Crear"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showConfirmCreate && pendingSubmitData && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowConfirmCreate(false);
            }}
          >
            <motion.div
              className="bg-white rounded-xl shadow-xl w-full max-w-md p-6"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.18 }}
            >
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Confirmar creación de usuario</h2>
              <div className="bg-gray-50 rounded-lg p-4 mb-6 text-sm space-y-2 max-h-64 overflow-y-auto">
                <div className="flex justify-between">
                  <span className="text-gray-600">Nombre:</span>
                  <span className="font-medium text-gray-800">{pendingSubmitData.nombre}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Email:</span>
                  <span className="font-medium text-gray-800 truncate">{pendingSubmitData.email}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-gray-200">
                  <span className="text-gray-600">Rol:</span>
                  <span className={`font-medium ${
                    pendingSubmitData.rol === "admin" ? "text-red-600" :
                    pendingSubmitData.rol === "propietario" ? "text-blue-600" :
                    "text-green-600"
                  }`}>
                    {pendingSubmitData.rol?.charAt(0).toUpperCase() + pendingSubmitData.rol?.slice(1)}
                  </span>
                </div>
                <div className="flex justify-between pt-2">
                  <span className="text-gray-600">Estado:</span>
                  <span className={`font-medium ${pendingSubmitData.activo ? "text-green-600" : "text-red-600"}`}>
                    {pendingSubmitData.activo ? "Activo" : "Inactivo"}
                  </span>
                </div>
              </div>
              <p className="text-sm text-gray-500 mb-6">¿Confirmas que todos los datos son correctos?</p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowConfirmCreate(false)}
                  className="px-4 py-2 text-sm rounded-lg border text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmSubmit}
                  disabled={saving}
                  className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  {saving ? "Guardando..." : "Confirmar"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmId && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmId(null);
            }}
          >
            <motion.div
              className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 text-center"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.18 }}
            >
              <div className="text-red-500 text-4xl mb-3">⚠</div>
              <h2 className="text-base font-semibold text-gray-800 mb-1">¿Eliminar usuario?</h2>
              <p className="text-sm text-gray-500 mb-6">Esta acción no se puede deshacer.</p>
              <div className="flex justify-center gap-3">
                <button
                  onClick={() => setConfirmId(null)}
                  className="px-4 py-2 text-sm rounded-lg border text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="px-4 py-2 text-sm rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
                >
                  {deleting ? "Eliminando..." : "Eliminar"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {changePasswordOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) closeChangePassword();
            }}
          >
            <div className="absolute inset-0 bg-black/40" />
            <motion.div
              className="relative bg-white rounded-lg shadow-lg w-full max-w-lg p-6 z-10"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.18 }}
            >
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Cambiar Contraseña</h2>

              <form onSubmit={handleChangePassword} className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Contraseña Actual</label>
                  <div className="relative">
                    <input
                      name="current_password"
                      type={showCurrentPassword ? "text" : "password"}
                      value={changePasswordForm.current_password}
                      onChange={handleChangePasswordChange}
                      maxLength={30}
                      className="w-full border rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {changePasswordErrors.current_password && (
                    <p className="mt-1 text-xs text-red-600">{changePasswordErrors.current_password}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Nueva Contraseña</label>
                  <div className="relative">
                    <input
                      name="new_password"
                      type={showNewPassword ? "text" : "password"}
                      value={changePasswordForm.new_password}
                      onChange={handleChangePasswordChange}
                      maxLength={30}
                      className="w-full border rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {changePasswordErrors.new_password && (
                    <p className="mt-1 text-xs text-red-600">{changePasswordErrors.new_password}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Confirmar Nueva Contraseña</label>
                  <div className="relative">
                    <input
                      name="confirm_password"
                      type={showConfirmPassword ? "text" : "password"}
                      value={changePasswordForm.confirm_password}
                      onChange={handleChangePasswordChange}
                      maxLength={30}
                      className="w-full border rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {changePasswordErrors.confirm_password && (
                    <p className="mt-1 text-xs text-red-600">{changePasswordErrors.confirm_password}</p>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={closeChangePassword}
                    className="px-4 py-2 text-sm rounded-lg border text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                  >
                    {changingPassword ? "Cambiando..." : "Cambiar Contraseña"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
