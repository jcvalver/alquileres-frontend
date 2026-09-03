import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Trash2, Plus, Home } from "lucide-react";
import toast from "react-hot-toast";
import { departamentosService } from "../services/departamentosService";
import { propietariosService } from "../services/propietariosService";
import { useAuth } from "../contexts/AuthProvider";
import { getErrorMessage } from "../lib/errors";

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

const EMPTY_FORM: Partial<Departamento> = {
  nombre: "",
  direccion: "",
  descripcion: "",
  precio_mensual: undefined,
  propietario_id: "",
  estado: "disponible",
};

function formatMoney(n: number | string) {
  return Number(n).toLocaleString("es-PE", { style: "currency", currency: "PEN", minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function estadoBadgeClass(estado?: string | null) {
  switch (estado) {
    case "disponible":    return "bg-green-100 text-green-700";
    case "ocupado":       return "bg-blue-100 text-blue-700";
    case "mantenimiento": return "bg-yellow-100 text-yellow-700";
    case "inactivo":      return "bg-red-100 text-red-600";
    default:              return "bg-gray-100 text-gray-500";
  }
}

export default function Departamentos() {
  const [departamentos, setDepartamentos] = useState<Departamento[]>([]);
  const [miDepartamento, setMiDepartamento] = useState<Departamento | null>(null);
  const [propietarios, setPropietarios] = useState<PropietarioOption[]>([]);
  const [error, setError] = useState<string>("");

  // Modal crear/editar
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Departamento>>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const firstInputRef = useRef<HTMLInputElement>(null);

  // Modal confirmación eliminar
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showConfirmCreate, setShowConfirmCreate] = useState(false);
  const [pendingSubmitData, setPendingSubmitData] = useState<any>(null);

  const { role: rol } = useAuth();
  const writeEnabled = rol === "admin" || rol === "propietario";

  useEffect(() => {
    if (rol === "inquilino") {
      loadMiDepartamento();
    } else {
      loadDepartamentos();
      if (rol === "admin") loadPropietarios();
    }
  }, []);

  useEffect(() => {
    if (modalOpen) {
      setTimeout(() => firstInputRef.current?.focus(), 50);
    }
  }, [modalOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showConfirmCreate) setShowConfirmCreate(false);
        else if (confirmId) setConfirmId(null);
        else if (modalOpen) closeModal();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [modalOpen, confirmId, showConfirmCreate]);

  const loadDepartamentos = async () => {
    try {
      setError("");
      const data = await departamentosService.getAll();
      setDepartamentos(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(getErrorMessage(e, "No se pudieron cargar los departamentos"));
    }
  };

  const loadPropietarios = async () => {
    try {
      const data = await propietariosService.getAll();
      setPropietarios(Array.isArray(data) ? data : []);
    } catch {
      // non-critical, form will show empty dropdown
    }
  };

  const loadMiDepartamento = async () => {
    try {
      setError("");
      const dep = await departamentosService.getMiActual();
      if (dep?.message) {
        setMiDepartamento(null);
        setError(dep.message);
        return;
      }
      setMiDepartamento(dep);
    } catch (e: any) {
      setError(getErrorMessage(e, "No se pudo cargar tu departamento actual"));
    }
  };

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setModalOpen(true);
  };

  const openEdit = (dep: Departamento) => {
    setForm({
      ...dep,
      estado: dep.estados_departamento?.nombre || dep.estado || "disponible",
    });
    setEditingId(dep.id);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writeEnabled || saving) return;
    
    const payload: Record<string, any> = {
      nombre: form.nombre,
      direccion: form.direccion,
      descripcion: form.descripcion,
      precio_mensual: form.precio_mensual,
      estado: form.estado || "disponible",
    };
    if (!editingId && rol === "admin" && form.propietario_id) {
      payload.propietario_id = form.propietario_id;
    }

    // Si es CREATE, mostrar confirmación
    if (!editingId) {
      setPendingSubmitData({ ...payload, propietario_name: form.propietario_id ? propietarios.find(p => p.id === form.propietario_id)?.nombre : null });
      setShowConfirmCreate(true);
      return;
    }

    // Si es UPDATE, enviar directamente
    setSaving(true);
    try {
      await departamentosService.update(editingId, payload);
      toast.success("Departamento actualizado");
      closeModal();
      loadDepartamentos();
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
      await departamentosService.create(pendingSubmitData);
      toast.success("Departamento creado");
      closeModal();
      setShowConfirmCreate(false);
      setPendingSubmitData(null);
      loadDepartamentos();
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
      await departamentosService.remove(confirmId);
      toast.success("Departamento eliminado");
      setConfirmId(null);
      loadDepartamentos();
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al eliminar"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-6xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Departamentos</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gestión de Departamentos registrados en el sistema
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
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {/* ── Vista inquilino ── */}
      {rol === "inquilino" ? (
        <div className="bg-white rounded-xl shadow-sm border p-6">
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
                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${
                    miDepartamento.tiene_contrato_activo ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                  }`}>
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
        /* Admin/propietario: Mobile cards + Desktop table */
        <div className="bg-white rounded-xl shadow-md border border-gray-200 ring-1 ring-gray-100">
          {departamentos.length === 0 ? (
            <div className="p-6">
              <p className="text-sm text-gray-400">No hay departamentos registrados.</p>
            </div>
          ) : (
            <>
              {/* Mobile */}
              <div className="sm:hidden space-y-3 p-4">
                {departamentos.map((dep) => (
                  <div key={dep.id} className="bg-white border rounded-lg p-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="text-sm font-semibold text-slate-800 truncate">{dep.nombre}</div>
                        <div className="text-xs text-slate-600 mt-1">{dep.descripcion}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold">{formatMoney(dep.precio_mensual)}</div>
                        <div className="text-xs text-slate-500 mt-1">{dep.tiene_contrato_activo ? "Activo" : "Sin contrato"}</div>
                        <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-semibold ${estadoBadgeClass(dep.estados_departamento?.nombre || dep.estado)}`}>
                          {dep.estados_departamento?.nombre || dep.estado || "—"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="text-sm text-slate-700">{dep.direccion}</div>
                      {writeEnabled && (
                        <div className="flex items-center gap-2">
                          <button onClick={() => openEdit(dep)} className="px-3 py-1 rounded bg-indigo-50 text-indigo-700 text-sm">Editar</button>
                          <button onClick={() => setConfirmId(dep.id)} className="px-3 py-1 rounded bg-red-50 text-red-600 text-sm">Eliminar</button>
                        </div>
                      )}
                    </div>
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
                      <th className="px-4 py-3 text-left">Descripción</th>
                      <th className="px-4 py-3 text-left">Dirección</th>
                      <th className="px-4 py-3 text-right">Precio mensual</th>
                      <th className="px-4 py-3 text-center">Estado</th>
                      <th className="px-4 py-3 text-center">Contrato</th>
                      {writeEnabled && <th className="px-4 py-3 text-center">Acciones</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {departamentos.map((dep, idx) => (
                      <tr key={dep.id} className="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/60 transition-colors">
                        <td className="px-4 py-3 text-center text-slate-400">{idx + 1}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-800 flex items-center gap-2">
                            <Home size={15} className="text-slate-400" />
                            {dep.nombre}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{dep.descripcion}</td>
                        <td className="px-4 py-3 text-slate-700">{dep.direccion}</td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-800">{formatMoney(dep.precio_mensual)}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${estadoBadgeClass(dep.estados_departamento?.nombre || dep.estado)}`}>
                            {dep.estados_departamento?.nombre || dep.estado || "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${dep.tiene_contrato_activo ? "bg-indigo-100 text-indigo-700" : "bg-gray-100 text-gray-500"}`}>
                            {dep.tiene_contrato_activo ? "Activo" : "Sin contrato"}
                          </span>
                        </td>
                        {writeEnabled && (
                          <td className="px-4 py-3 text-center">
                            <div className="flex justify-center gap-1">
                              <button onClick={() => openEdit(dep)} title="Editar departamento" className="p-1.5 rounded-md text-indigo-600 hover:bg-indigo-50 transition-colors">
                                <Pencil size={15} />
                              </button>
                              <button onClick={() => setConfirmId(dep.id)} title="Eliminar departamento" className="p-1.5 rounded-md text-red-500 hover:bg-red-50 transition-colors">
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
      )}

      {/* ── Modal crear/editar ── */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
            <motion.div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6" initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 12 }} transition={{ duration: 0.18 }}>
              <h2 className="text-lg font-semibold text-gray-800 mb-5">{editingId ? "Editar departamento" : "Nuevo departamento"}</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                {!editingId && rol === "admin" && (
                  <div>
                    <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Propietario <span className="text-red-400">*</span></label>
                    <select value={form.propietario_id || ""} onChange={(e) => setForm({ ...form, propietario_id: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" required>
                      <option value="">Seleccionar propietario...</option>
                      {propietarios.map((p) => (
                        <option key={String(p.id)} value={String(p.id)}>{p.nombre}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Nombre</label>
                  <input ref={firstInputRef} type="text" value={form.nombre || ""} onChange={(e) => setForm({ ...form, nombre: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" required />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Dirección<span className="ml-1 normal-case text-gray-400">({(form.direccion || "").length}/100)</span></label>
                  <input type="text" value={form.direccion || ""} onChange={(e) => setForm({ ...form, direccion: e.target.value })} maxLength={100} className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" required />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Descripción<span className="ml-1 normal-case text-gray-400">({(form.descripcion || "").length}/200)</span></label>
                  <textarea rows={3} maxLength={200} value={form.descripcion || ""} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none" />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Precio mensual (PEN)</label>
                  <input type="number" min={0} value={form.precio_mensual ?? ""} onChange={(e) => setForm({ ...form, precio_mensual: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" required />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Estado</label>
                  <select value={form.estado || "disponible"} onChange={(e) => setForm({ ...form, estado: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                    <option value="disponible">Disponible</option>
                    <option value="ocupado">Ocupado</option>
                    <option value="mantenimiento">Mantenimiento</option>
                    <option value="inactivo">Inactivo</option>
                  </select>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <button type="button" onClick={closeModal} className="px-4 py-2 text-sm rounded-lg border text-gray-600 hover:bg-gray-50 transition-colors">Cancelar</button>
                  <button type="submit" disabled={saving} className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors">{saving ? "Guardando..." : editingId ? "Actualizar" : "Crear"}</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Modal confirmación crear ── */}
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
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Confirmar creación de departamento</h2>
              <div className="bg-gray-50 rounded-lg p-4 mb-6 text-sm space-y-2 max-h-64 overflow-y-auto">
                <div className="flex justify-between">
                  <span className="text-gray-600">Nombre:</span>
                  <span className="font-medium text-gray-800">{pendingSubmitData.nombre}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Dirección:</span>
                  <span className="font-medium text-gray-800 text-right">{pendingSubmitData.direccion}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Precio/mes:</span>
                  <span className="font-medium text-gray-800">{formatMoney(pendingSubmitData.precio_mensual)}</span>
                </div>
                {pendingSubmitData.propietario_name && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Propietario:</span>
                    <span className="font-medium text-gray-800">{pendingSubmitData.propietario_name}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-gray-200">
                  <span className="text-gray-600">Estado:</span>
                  <span className="font-medium text-gray-800">
                    {pendingSubmitData.estado?.charAt(0).toUpperCase() + pendingSubmitData.estado?.slice(1)}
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

      {/* ── Modal confirmación eliminar ── */}
      <AnimatePresence>
        {confirmId && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { if (e.target === e.currentTarget) setConfirmId(null); }}>
            <motion.div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 text-center" initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 12 }} transition={{ duration: 0.18 }}>
              <div className="text-red-500 text-4xl mb-3">⚠</div>
              <h2 className="text-base font-semibold text-gray-800 mb-1">¿Eliminar departamento?</h2>
              <p className="text-sm text-gray-500 mb-6">Esta acción no se puede deshacer.</p>
              <div className="flex justify-center gap-3">
                <button onClick={() => setConfirmId(null)} className="px-4 py-2 text-sm rounded-lg border text-gray-600 hover:bg-gray-50 transition-colors">Cancelar</button>
                <button onClick={handleDelete} disabled={deleting} className="px-4 py-2 text-sm rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors">{deleting ? "Eliminando..." : "Eliminar"}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
