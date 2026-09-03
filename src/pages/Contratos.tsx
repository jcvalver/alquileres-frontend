import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FileText, Pencil, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { contratosService } from "../services/contratosService";
import { departamentosService } from "../services/departamentosService";
import { inquilinosService } from "../services/inquilinosService";
import { useAuth } from "../contexts/AuthProvider";
import { getErrorMessage } from "../lib/errors";

type Contrato = {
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
};

type DepartamentoOption = {
  id: string | number;
  nombre: string;
  precio_mensual: number | string;
};

type InquilinoOption = {
  id: string | number;
  nombre: string;
  apellido?: string | null;
};

const EMPTY_FORM = {
  departamento_id: "",
  inquilino_id: "",
  fecha_inicio: "",
  fecha_fin: "",
  monto_mensual: "",
  dia_vencimiento: "5",
  estado: "activo",
};

type FormErrors = Partial<Record<keyof typeof EMPTY_FORM, string>>;

function toInputDate(raw?: string | null) {
  if (!raw) return "";
  const s = String(raw);
  // Extract date part without timezone conversion
  // Handles both "YYYY-MM-DD" and "YYYY-MM-DDTHH:mm:ss.sssZ" formats
  return s.split("T")[0];
}

function formatDate(raw?: string | null) {
  if (!raw) return "—";
  const s = String(raw);
  const datePart = s.split("T")[0]; // Extract YYYY-MM-DD without timezone
  const [year, month, day] = datePart.split("-");
  if (!year || !month || !day) return "—";
  // Format as DD/MM/YYYY in local timezone context
  return `${day}/${month}/${year}`;
}

function formatMoney(n: number | string) {
  return Number(n).toLocaleString("es-PE", {
    style: "currency",
    currency: "PEN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function estadoBadgeClass(estado?: string | null) {
  switch (estado) {
    case "activo":     return "bg-green-100 text-green-700";
    case "vencido":    return "bg-yellow-100 text-yellow-700";
    case "finalizado": return "bg-gray-100 text-gray-600";
    default:           return "bg-slate-100 text-slate-600";
  }
}

export default function Contratos() {
  const { role } = useAuth();
  const writeEnabled = role === "admin" || role === "propietario";

  const [contratos, setContratos] = useState<Contrato[]>([]);
  const [departamentos, setDepartamentos] = useState<DepartamentoOption[]>([]);
  const [inquilinos, setInquilinos] = useState<InquilinoOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const firstInputRef = useRef<HTMLSelectElement>(null);

  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showConfirmCreate, setShowConfirmCreate] = useState(false);
  const [pendingSubmitData, setPendingSubmitData] = useState<any>(null);

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (modalOpen) {
      setTimeout(() => {
        firstInputRef.current?.focus();
      }, 50);
    }
  }, [modalOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showConfirmCreate) setShowConfirmCreate(false);
        else if (confirmId) setConfirmId(null);
        else if (modalOpen) {
          setModalOpen(false);
          setEditId(null);
          setForm({ ...EMPTY_FORM });
          setErrors({});
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [modalOpen, confirmId, showConfirmCreate]);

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
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setForm({ ...EMPTY_FORM });
    setErrors({});
    setEditId(null);
    setModalOpen(true);
  };

  const openEdit = (c: Contrato) => {
    setForm({
      departamento_id: String(c.departamento_id),
      inquilino_id: String(c.inquilino_id),
      fecha_inicio: toInputDate(c.fecha_inicio),
      fecha_fin: toInputDate(c.fecha_fin),
      monto_mensual: String(c.monto_mensual ?? ""),
      dia_vencimiento: String(c.dia_vencimiento ?? 5),
      estado: c.estados_contrato?.nombre || "activo",
    });
    setErrors({});
    setEditId(String(c.id));
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditId(null);
    setForm({ ...EMPTY_FORM });
    setErrors({});
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const updated = { ...prev, [name]: value };
      // Auto-fill precio mensual when departamento is selected
      if (name === "departamento_id" && value) {
        const selectedDept = departamentos.find((d) => String(d.id) === value);
        if (selectedDept) {
          updated.monto_mensual = String(selectedDept.precio_mensual);
        }
      }
      return updated;
    });
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const validateForm = () => {
    const nextErrors: FormErrors = {};

    if (!editId && !form.departamento_id) nextErrors.departamento_id = "Selecciona un departamento";
    if (!editId && !form.inquilino_id) nextErrors.inquilino_id = "Selecciona un inquilino";

    if (!form.fecha_inicio) nextErrors.fecha_inicio = "La fecha de inicio es obligatoria";
    if (form.fecha_fin && form.fecha_inicio && form.fecha_fin < form.fecha_inicio) {
      nextErrors.fecha_fin = "La fecha fin no puede ser menor a la fecha de inicio";
    }

    if (!form.monto_mensual || Number(form.monto_mensual) <= 0) {
      nextErrors.monto_mensual = "El monto mensual debe ser mayor que 0";
    }

    const dia = Number(form.dia_vencimiento);
    if (!form.dia_vencimiento || Number.isNaN(dia) || dia < 1 || dia > 31) {
      nextErrors.dia_vencimiento = "El día de vencimiento debe estar entre 1 y 31";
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

    // Si es CREATE, mostrar confirmación
    if (!editId) {
      const selectedDept = departamentos.find((d) => String(d.id) === form.departamento_id);
      const selectedInq = inquilinos.find((i) => String(i.id) === form.inquilino_id);
      setPendingSubmitData({
        departamento_id: Number(form.departamento_id),
        inquilino_id: Number(form.inquilino_id),
        fecha_inicio: form.fecha_inicio,
        fecha_fin: form.fecha_fin || null,
        monto_mensual: Number(form.monto_mensual),
        dia_vencimiento: Number(form.dia_vencimiento),
        estado: form.estado,
        departamento_name: selectedDept?.nombre,
        inquilino_name: selectedInq ? `${selectedInq.nombre}${selectedInq.apellido ? ` ${selectedInq.apellido}` : ""}` : null,
      });
      setShowConfirmCreate(true);
      return;
    }

    // Si es UPDATE, enviar directamente
    setSaving(true);
    try {
      const payload = {
        fecha_inicio: form.fecha_inicio,
        fecha_fin: form.fecha_fin || null,
        monto_mensual: Number(form.monto_mensual),
        dia_vencimiento: Number(form.dia_vencimiento),
        estado: form.estado,
      };
      await contratosService.update(BigInt(editId), payload);
      toast.success("Contrato actualizado");
      closeModal();
      await loadData();
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al guardar contrato"));
    } finally {
      setSaving(false);
    }
  };

  const confirmSubmit = async () => {
    if (!pendingSubmitData) return;
    setSaving(true);
    try {
      await contratosService.create(pendingSubmitData);
      toast.success("Contrato creado");
      closeModal();
      setShowConfirmCreate(false);
      setPendingSubmitData(null);
      await loadData();
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al guardar contrato"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmId || !writeEnabled || deleting) return;
    setDeleting(true);
    try {
      await contratosService.remove(BigInt(confirmId));
      toast.success("Contrato eliminado");
      setConfirmId(null);
      await loadData();
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al eliminar contrato"));
    } finally {
      setDeleting(false);
    }
  };

  const inquilinoLabel = (c: Contrato) => {
    const n = c.inquilinos?.nombre || "";
    const a = c.inquilinos?.apellido || "";
    const full = `${n} ${a}`.trim();
    return full || "—";
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-6xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Contratos</h1>
          <p className="text-sm text-gray-500 mt-1">Gestión de contratos de alquiler</p>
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
          <div className="p-6">
            <p className="text-sm text-gray-400">Cargando contratos...</p>
          </div>
        ) : contratos.length === 0 ? (
          <div className="p-6">
            <p className="text-sm text-gray-400">No hay contratos registrados.</p>
          </div>
        ) : (
          <>
            {/* Mobile: Cards */}
            <div className="sm:hidden space-y-3 p-4">
              {contratos.map((c) => (
                <div key={String(c.id)} className="bg-white border rounded-lg p-3 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-slate-800 truncate">{c.departamentos?.nombre || "—"}</div>
                      <div className="text-xs text-slate-600 mt-1">{inquilinoLabel(c)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold">{formatMoney(c.monto_mensual)}</div>
                      <div className="text-xs text-slate-500">Vence: {c.dia_vencimiento}</div>
                    </div>
                  </div>

                  <div className="mt-3 text-sm text-slate-700 space-y-1">
                    <div><span className="text-xs text-gray-400">Inicio</span> <div>{formatDate(c.fecha_inicio)}</div></div>
                    <div><span className="text-xs text-gray-400">Fin</span> <div>{formatDate(c.fecha_fin)}</div></div>
                    <div className="pt-1 flex items-center justify-between">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${estadoBadgeClass(c.estados_contrato?.nombre)}`}>{c.estados_contrato?.nombre}</span>
                      {writeEnabled && (
                        <div className="flex items-center gap-2">
                          <button onClick={() => openEdit(c)} className="px-3 py-1 rounded bg-indigo-50 text-indigo-700 text-sm">Editar</button>
                          <button onClick={() => setConfirmId(String(c.id))} className="px-3 py-1 rounded bg-red-50 text-red-600 text-sm">Eliminar</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop/tablet: table with horizontal scroll */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm min-w-[900px]">
                <thead className="bg-slate-100 text-slate-600 uppercase text-xs border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-center w-10">#</th>
                    <th className="px-4 py-3 text-left">Departamento</th>
                    <th className="px-4 py-3 text-left">Inquilino</th>
                    <th className="px-4 py-3 text-left">Inicio</th>
                    <th className="px-4 py-3 text-left">Fin</th>
                    <th className="px-4 py-3 text-right">Precio mensual</th>
                    <th className="px-4 py-3 text-center">Vence</th>
                    <th className="px-4 py-3 text-center">Estado</th>
                    {writeEnabled && <th className="px-4 py-3 text-center">Acciones</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {contratos.map((c, idx) => (
                    <tr key={c.id} className="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/60 transition-colors">
                      <td className="px-4 py-3 text-center text-slate-400">{idx + 1}</td>
                      <td className="px-4 py-3 text-slate-800 font-semibold">{c.departamentos?.nombre || "—"}</td>
                      <td className="px-4 py-3 text-slate-700">
                        <span className="inline-flex items-center gap-2">
                          <FileText size={14} className="text-slate-400" />
                          {inquilinoLabel(c)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{formatDate(c.fecha_inicio)}</td>
                      <td className="px-4 py-3 text-slate-700">{formatDate(c.fecha_fin)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-800">{formatMoney(c.monto_mensual)}</td>
                      <td className="px-4 py-3 text-center text-slate-700">{c.dia_vencimiento}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${estadoBadgeClass(c.estados_contrato?.nombre)}`}>
                          {c.estados_contrato?.nombre}
                        </span>
                      </td>
                      {writeEnabled && (
                        <td className="px-4 py-3 text-center">
                          <div className="flex justify-center gap-1">
                            <button
                              onClick={() => openEdit(c)}
                              title="Editar contrato"
                              className="p-1.5 rounded-md text-indigo-600 hover:bg-indigo-50 transition-colors"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => setConfirmId(String(c.id))}
                              title="Eliminar contrato"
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
                {editId ? "Editar contrato" : "Nuevo contrato"}
              </h2>

              <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Departamento</label>
                  <select
                    ref={firstInputRef}
                    name="departamento_id"
                    value={form.departamento_id}
                    onChange={handleChange}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required={!editId}
                    disabled={!!editId}
                  >
                    <option value="">Selecciona un departamento</option>
                    {departamentos.map((d) => (
                      <option key={d.id} value={String(d.id)}>
                        {d.nombre}
                      </option>
                    ))}
                  </select>
                  {editId && <p className="mt-1 text-xs text-gray-400">No se puede cambiar en edición.</p>}
                  {errors.departamento_id && <p className="mt-1 text-xs text-red-600">{errors.departamento_id}</p>}
                </div>

                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Inquilino</label>
                  <select
                    name="inquilino_id"
                    value={form.inquilino_id}
                    onChange={handleChange}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required={!editId}
                    disabled={!!editId}
                  >
                    <option value="">Selecciona un inquilino</option>
                    {inquilinos.map((i) => (
                      <option key={i.id} value={String(i.id)}>
                        {`${i.nombre}${i.apellido ? ` ${i.apellido}` : ""}`}
                      </option>
                    ))}
                  </select>
                  {editId && <p className="mt-1 text-xs text-gray-400">No se puede cambiar en edición.</p>}
                  {errors.inquilino_id && <p className="mt-1 text-xs text-red-600">{errors.inquilino_id}</p>}
                </div>

                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Fecha inicio</label>
                  <input
                    type="date"
                    name="fecha_inicio"
                    value={form.fecha_inicio}
                    onChange={handleChange}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  />
                  {errors.fecha_inicio && <p className="mt-1 text-xs text-red-600">{errors.fecha_inicio}</p>}
                </div>

                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Fecha fin</label>
                  <input
                    type="date"
                    name="fecha_fin"
                    value={form.fecha_fin}
                    onChange={handleChange}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  {errors.fecha_fin && <p className="mt-1 text-xs text-red-600">{errors.fecha_fin}</p>}
                </div>

                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Precio mensual (PEN)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    name="monto_mensual"
                    value={form.monto_mensual}
                    onChange={handleChange}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  />
                  {errors.monto_mensual && <p className="mt-1 text-xs text-red-600">{errors.monto_mensual}</p>}
                </div>

                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Día de vencimiento</label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    name="dia_vencimiento"
                    value={form.dia_vencimiento}
                    onChange={handleChange}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  />
                  {errors.dia_vencimiento && <p className="mt-1 text-xs text-red-600">{errors.dia_vencimiento}</p>}
                </div>

                <div>
                  <label className="block text-xs text-gray-500 uppercase tracking-wide mb-1">Estado</label>
                  <select
                    name="estado"
                    value={form.estado}
                    onChange={handleChange}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    required
                  >
                    <option value="activo">Activo</option>
                    <option value="vencido">Vencido</option>
                    <option value="finalizado">Finalizado</option>
                  </select>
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
                    {saving ? "Guardando..." : editId ? "Actualizar" : "Crear"}
                  </button>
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
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Confirmar creación de contrato</h2>
              <div className="bg-gray-50 rounded-lg p-4 mb-6 text-sm space-y-2 max-h-64 overflow-y-auto">
                <div className="flex justify-between">
                  <span className="text-gray-600">Departamento:</span>
                  <span className="font-medium text-gray-800 text-right">{pendingSubmitData.departamento_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Inquilino:</span>
                  <span className="font-medium text-gray-800 text-right">{pendingSubmitData.inquilino_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Inicio:</span>
                  <span className="font-medium text-gray-800">{formatDate(pendingSubmitData.fecha_inicio)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Fin:</span>
                  <span className="font-medium text-gray-800">{formatDate(pendingSubmitData.fecha_fin)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Precio/mes:</span>
                  <span className="font-medium text-gray-800">{formatMoney(pendingSubmitData.monto_mensual)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Vence día:</span>
                  <span className="font-medium text-gray-800">{pendingSubmitData.dia_vencimiento}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-gray-200">
                  <span className="text-gray-600">Estado:</span>
                  <span className="font-medium text-gray-800 capitalize">{pendingSubmitData.estado}</span>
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
              <h2 className="text-base font-semibold text-gray-800 mb-1">¿Eliminar contrato?</h2>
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
    </div>
  );
}
