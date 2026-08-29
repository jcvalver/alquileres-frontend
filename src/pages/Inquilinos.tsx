import { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, Trash2, UserRound } from "lucide-react";
import toast from "react-hot-toast";
import { inquilinosService } from "../services/inquilinosService";
import { propietariosService } from "../services/propietariosService";
import { canWrite, getRole } from "../lib/auth";
import { getErrorMessage } from "../lib/errors";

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

const EMPTY_FORM = {
  nombre: "",
  apellido: "",
  dni: "",
  telefono: "",
  correo: "",
  direccion: "",
  propietario_id: "",
  activo: true,
};

type FormErrors = Partial<Record<keyof typeof EMPTY_FORM, string>>;

function formatPhonePE(phone?: string | null) {
  if (!phone) return "—";
  const digits = String(phone).replace(/\D/g, "");
  if (!digits) return "—";
  const local = digits.startsWith("51") ? digits.slice(2) : digits;
  const groups = local.match(/.{1,3}/g) || [local];
  return `+51 ${groups.join(" ")}`.trim();
}

export default function Inquilinos() {
  const rol = getRole();
  const writeEnabled = canWrite();

  if (rol === "inquilino") return <Navigate to="/" replace />;

  const [inquilinos, setInquilinos] = useState<Inquilino[]>([]);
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
        else if (modalOpen) closeModal();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [modalOpen, confirmId]);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const list = await inquilinosService.getAll();
      setInquilinos(Array.isArray(list) ? list : []);

      if (rol === "admin") {
        const list = await propietariosService.getAll();
        setPropietarios(Array.isArray(list) ? list : []);
      } else {
        setPropietarios([]);
      }
    } catch (e: any) {
      const message = getErrorMessage(e, "No se pudieron cargar los inquilinos");
      setError(message);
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

  const openEdit = (inq: Inquilino) => {
    setForm({
      nombre: inq.nombre || "",
      apellido: inq.apellido || "",
      dni: inq.dni || "",
      telefono: inq.telefono || "",
      correo: inq.correo || "",
      direccion: inq.direccion || "",
      propietario_id: String(inq.propietario_id || ""),
      activo: inq.activo !== undefined ? inq.activo : true,
    });
    setErrors({});
    setEditingId(String(inq.id));
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setErrors({});
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target as any;
    const normalizedValue = 
      name === "dni" || name === "telefono" 
        ? value.replace(/\D/g, "") 
        : type === "checkbox"
          ? (e.target as HTMLInputElement).checked
          : value;
    setForm({ ...form, [name]: normalizedValue });
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const validateForm = () => {
    const nextErrors: FormErrors = {};
    const emailValue = String(form.correo || "").trim();

    if (!form.nombre.trim()) nextErrors.nombre = "El nombre es obligatorio";
    else if (form.nombre.trim().length > 50) nextErrors.nombre = "Máximo 50 caracteres";

    if (form.apellido && form.apellido.trim().length > 50) nextErrors.apellido = "Máximo 50 caracteres";

    if (!/^[0-9]{8}$/.test(form.dni)) nextErrors.dni = "El DNI debe tener exactamente 8 dígitos";

    if (form.telefono && !/^[0-9]{9}$/.test(form.telefono)) nextErrors.telefono = "El teléfono debe tener exactamente 9 dígitos";

    if (emailValue && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) nextErrors.correo = "El correo no tiene un formato válido";

    if (form.direccion && form.direccion.trim().length > 100) nextErrors.direccion = "Máximo 100 caracteres";

    if (rol === "admin" && !form.propietario_id) {
      nextErrors.propietario_id = "Debes seleccionar un propietario";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writeEnabled || saving) return;
    if (!validateForm()) {
      toast.error("Revisa los campos marcados");
      return;
    }

    const payload: any = {
      nombre: form.nombre,
      apellido: form.apellido,
      dni: form.dni,
      telefono: form.telefono,
      correo: form.correo,
      direccion: form.direccion,
      activo: form.activo,
    };

    if (rol === "admin") {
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
      await inquilinosService.update(editingId, payload);
      toast.success("Inquilino actualizado");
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
      await inquilinosService.create(pendingSubmitData);
      toast.success("Inquilino registrado");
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
    if (!confirmId || !writeEnabled || deleting) return;
    setDeleting(true);
    try {
      await inquilinosService.remove(confirmId);
      toast.success("Inquilino eliminado");
      setConfirmId(null);
      await loadData();
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al eliminar"));
    } finally {
      setDeleting(false);
    }
  };

  const displayName = (inq: Inquilino) => `${inq.nombre}${inq.apellido ? ` ${inq.apellido}` : ""}`;

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-6xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Inquilinos</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gestión de inquilinos registrados en el sistema
          </p>
        </div>
        {writeEnabled && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm hover:shadow transition-all"
          >
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
              <Plus size={14} />
            </span>
            Nuevo
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-md border border-gray-200 ring-1 ring-gray-100">
        {loading ? (
          <p className="text-sm text-gray-400 p-6">Cargando inquilinos...</p>
        ) : inquilinos.length === 0 ? (
          <p className="text-sm text-gray-400 p-6">No hay inquilinos registrados.</p>
        ) : (
          <>
            {/* Mobile: cards */}
            <div className="sm:hidden p-4 space-y-3">
              {inquilinos.map((inq) => (
                <div key={inq.id} className="bg-white border rounded-lg p-3 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-slate-800 truncate">{displayName(inq)}</div>
                      <div className="text-xs text-slate-600 mt-1">DNI: {inq.dni}</div>
                      <div className="text-xs text-slate-600 mt-1">{formatPhonePE(inq.telefono)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold">{inq.correo || "—"}</div>
                      <div className="text-xs text-slate-500 mt-1">{inq.direccion || "—"}</div>
                    </div>
                  </div>

                  {writeEnabled && (
                    <div className="mt-3 flex items-center justify-end gap-2">
                      <button onClick={() => openEdit(inq)} className="px-3 py-1 rounded bg-indigo-50 text-indigo-700 text-sm">Editar</button>
                      <button onClick={() => setConfirmId(String(inq.id))} className="px-3 py-1 rounded bg-red-50 text-red-600 text-sm">Eliminar</button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop/tablet */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm min-w-[900px]">
                <thead className="bg-slate-100 text-slate-600 uppercase text-xs border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-center w-10">#</th>
                    <th className="px-4 py-3 text-left">Nombre</th>
                    <th className="px-4 py-3 text-left">DNI</th>
                    <th className="px-4 py-3 text-left">Teléfono</th>
                    <th className="px-4 py-3 text-left">Correo</th>
                    <th className="px-4 py-3 text-left">Dirección</th>
                    <th className="px-4 py-3 text-center">Estado</th>
                    {writeEnabled && <th className="px-4 py-3 text-center">Acciones</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inquilinos.map((inq, idx) => (
                    <tr key={inq.id} className="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/60 transition-colors">
                      <td className="px-4 py-3 text-center text-slate-400">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800 flex items-center gap-2">
                          <UserRound size={15} className="text-slate-400" />
                          {displayName(inq)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{inq.dni}</td>
                      <td className="px-4 py-3 text-slate-700">{formatPhonePE(inq.telefono)}</td>
                      <td className="px-4 py-3 text-slate-700">{inq.correo || "—"}</td>
                      <td className="px-4 py-3 text-slate-700">{inq.direccion || "—"}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`text-xs font-semibold px-2 py-1 rounded ${inq.activo ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
                          {inq.activo ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      {writeEnabled && (
                        <td className="px-4 py-3 text-center">
                          <div className="flex justify-center gap-1">
                            <button
                              onClick={() => openEdit(inq)}
                              title="Editar inquilino"
                              className="p-1.5 rounded-md text-indigo-600 hover:bg-indigo-50 transition-colors"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => setConfirmId(String(inq.id))}
                              title="Eliminar inquilino"
                              className="p-1.5 rounded-md text-red-500 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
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
                {editingId ? "Editar inquilino" : "Nuevo inquilino"}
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
                    maxLength={50}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  />
                  <p className="mt-1 text-[11px] text-gray-400">{form.nombre.length}/50</p>
                  {errors.nombre && <p className="mt-1 text-xs text-red-600">{errors.nombre}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Apellido</label>
                  <input
                    name="apellido"
                    type="text"
                    value={form.apellido}
                    onChange={handleChange}
                    maxLength={50}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  <p className="mt-1 text-[11px] text-gray-400">{form.apellido.length}/50</p>
                  {errors.apellido && <p className="mt-1 text-xs text-red-600">{errors.apellido}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">DNI</label>
                  <input
                    name="dni"
                    type="text"
                    value={form.dni}
                    onChange={handleChange}
                    inputMode="numeric"
                    maxLength={8}
                    pattern="[0-9]{8}"
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  />
                  {errors.dni && <p className="mt-1 text-xs text-red-600">{errors.dni}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Teléfono</label>
                  <input
                    name="telefono"
                    type="text"
                    value={form.telefono}
                    onChange={handleChange}
                    inputMode="numeric"
                    maxLength={9}
                    pattern="[0-9]{9}"
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  {errors.telefono && <p className="mt-1 text-xs text-red-600">{errors.telefono}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Correo</label>
                  <input
                    name="correo"
                    type="email"
                    value={form.correo}
                    onChange={handleChange}
                    maxLength={80}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  {errors.correo && <p className="mt-1 text-xs text-red-600">{errors.correo}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Dirección</label>
                  <input
                    name="direccion"
                    type="text"
                    value={form.direccion}
                    onChange={handleChange}
                    maxLength={100}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  <p className="mt-1 text-[11px] text-gray-400">{form.direccion.length}/100</p>
                  {errors.direccion && <p className="mt-1 text-xs text-red-600">{errors.direccion}</p>}
                </div>

                {rol === "admin" && (
                  <div>
                    <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Propietario</label>
                    <select
                      name="propietario_id"
                      value={form.propietario_id}
                      onChange={handleChange}
                      className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      required
                    >
                      <option value="">Selecciona un propietario</option>
                      {propietarios.map((p) => (
                        <option key={p.id} value={String(p.id)}>
                          {p.nombre}{p.correo ? ` - ${p.correo}` : ""}
                        </option>
                      ))}
                    </select>
                    {errors.propietario_id && <p className="mt-1 text-xs text-red-600">{errors.propietario_id}</p>}
                    {propietarios.length === 0 && (
                      <p className="text-xs text-gray-400 mt-1">
                        No hay propietarios disponibles para asignar.
                      </p>
                    )}
                    {editingId && (
                      <p className="text-xs text-amber-600 mt-1">
                        ⚠ El cambio de propietario solo se permite si el inquilino no tiene contratos activos.
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      name="activo"
                      type="checkbox"
                      checked={form.activo}
                      onChange={handleChange}
                      className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-sm text-gray-700">Activo</span>
                  </label>
                </div>

                <div className="flex justify-end gap-3 pt-2">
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
              <h2 className="text-base font-semibold text-gray-800 mb-1">¿Eliminar inquilino?</h2>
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
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Confirmar creación de inquilino</h2>
              <div className="bg-gray-50 rounded-lg p-4 mb-6 text-sm space-y-2 max-h-64 overflow-y-auto">
                <div className="flex justify-between">
                  <span className="text-gray-600">Nombre:</span>
                  <span className="font-medium text-gray-800">{pendingSubmitData.nombre}</span>
                </div>
                {pendingSubmitData.apellido && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Apellido:</span>
                    <span className="font-medium text-gray-800">{pendingSubmitData.apellido}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">DNI:</span>
                  <span className="font-medium text-gray-800">{pendingSubmitData.dni}</span>
                </div>
                {pendingSubmitData.telefono && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Teléfono:</span>
                    <span className="font-medium text-gray-800">{pendingSubmitData.telefono}</span>
                  </div>
                )}
                {pendingSubmitData.correo && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Correo:</span>
                    <span className="font-medium text-gray-800 truncate">{pendingSubmitData.correo}</span>
                  </div>
                )}
                {pendingSubmitData.direccion && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Dirección:</span>
                    <span className="font-medium text-gray-800 truncate">{pendingSubmitData.direccion}</span>
                  </div>
                )}
                {rol === "admin" && pendingSubmitData.propietario_id && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Propietario:</span>
                    <span className="font-medium text-gray-800">{propietarios.find(p => String(p.id) === String(pendingSubmitData.propietario_id))?.nombre || pendingSubmitData.propietario_id}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-gray-200">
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
    </div>
  );
}
