import { useEffect, useState, useRef } from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "../components/ui/select";
import { cn } from "../lib/utils"; // utilidad de shadcn para combinar clases
import { XCircle, Home, Wrench, Zap, DollarSign } from "lucide-react";
import DatePicker from "react-datepicker";
import { es } from "date-fns/locale";

interface EstadoPago {
  id: number;
  nombre: string;
}

interface TipoPago {
  id: number;
  nombre: string;
  contrato_id?: number | null;
}

interface Pago {
  id: number;
  periodo: string;
  fecha_pago?: string;
  monto_esperado: number;
  monto_pagado?: number;
  metodo: string;
  estado_id: number; //in
  estados_pago?: { id: number; nombre: string }; //out
  notas?: string;
  tipo_pago_id?: number;
  tipos_pago?: { id: number; nombre: string };
}

interface ContratoPagos {
  contrato_id: number;
  inquilino: string;
  departamento: string;
  pagos: Pago[];
}

export default function PagosPorContrato() {
  const [data, setData] = useState<ContratoPagos[]>([]);
  const [loading, setLoading] = useState(true);
  const [openAccordion, setOpenAccordion] = useState<string | undefined>(
    undefined
  );
  const [nuevoPago, setNuevoPago] = useState<{ [key: number]: Partial<Pago> }>(
    {}
  );
  const [editandoPago, setEditandoPago] = useState<{
    [key: number]: Partial<Pago>;
  }>({});
  const [estados, setEstados] = useState<EstadoPago[]>([]);

  const [tipos, setTipos] = useState<TipoPago[]>([]);
  // active tipo tab por contrato: 'all' | tipoId
  const [activeTipoTab, setActiveTipoTab] = useState<
    { [contratoId: number]: number | "all" }
  >({});

  const API_URL = "http://localhost:4000";

  // Modal para nuevo pago
  const [modalOpen, setModalOpen] = useState(false);
  const [modalContratoId, setModalContratoId] = useState<number | null>(null);
  const [modalTipos, setModalTipos] = useState<TipoPago[]>([]);
  const [modalForm, setModalForm] = useState<Partial<Pago>>({});
  const modalRef = useRef<HTMLDivElement | null>(null);

  // Esc to close and autofocus first field when modal opens
  useEffect(() => {
    if (!modalOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  // Helpers para evitar shift de zona horaria al parsear YYYY-MM-DD
  const parseISOToLocalDate = (raw?: string | null): Date | null => {
    if (!raw) return null;

    let iso = raw.trim();

    // Si viene un timestamp con hora (ej: 2025-11-01T00:00:00.000Z), quedarnos solo con la parte fecha
    if (iso.includes("T")) iso = iso.split("T")[0];

    // Si es timestamp numérico (ms desde epoch)
    if (/^\d+$/.test(iso)) {
      const ts = Number(iso);
      if (!Number.isNaN(ts)) return new Date(ts);
    }

    const parts = iso.split("-").map((p) => Number(p));

    // YYYY-MM
    if (parts.length === 2 && parts.every((n) => !Number.isNaN(n))) {
      const [y, m] = parts;
      return new Date(y, m - 1, 1);
    }

    // YYYY-MM-DD
    if (parts.length >= 3 && parts.slice(0, 3).every((n) => !Number.isNaN(n))) {
      const [y, m, d] = parts;
      return new Date(y, m - 1, d);
    }

    // Fallback: intentar Date constructor
    const fallback = new Date(raw);
    return isNaN(fallback.getTime()) ? null : fallback;
  };

  const formatDateToISO = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  // 🔹 Cargar pagos agrupados
  useEffect(() => {
    fetch(`${API_URL}/api/pagos/agrupados`)
      .then((res) => res.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // 🔹 Cargar estados de pago
  useEffect(() => {
    fetch(`${API_URL}/api/estadosPago`)
      .then((res) => res.json())
      .then(setEstados)
      .catch(console.error);
  }, []);

   // 🔹 Cargar tipos de pago (puede filtrar por contrato en backend; aquí traemos todos)
  useEffect(() => {
    fetch(`${API_URL}/api/tiposPago`)
      .then((res) => res.json())
      .then((list: TipoPago[]) => setTipos(list || []))
      .catch(console.error);
  }, []);

  // 🔹 Agregar nuevo pago
  const handleAgregarPago = async (contratoId: number, form?: Partial<Pago>) => {
    const pago = form ?? nuevoPago[contratoId];
    // establecer un monto esperado por defecto si no viene
    pago.monto_esperado = pago.monto_esperado ?? 1000;

    if (!pago?.periodo || pago.monto_pagado === undefined || !pago?.fecha_pago) {
      alert("Completa al menos periodo, monto o fecha de pago");
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/pagos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contrato_id: contratoId,
          periodo: pago.periodo,
          fecha_pago: pago.fecha_pago || null,
          monto_esperado: pago.monto_esperado,
          monto_pagado: pago.monto_pagado || 0,
          metodo: pago.metodo || "efectivo",
          estado_id: pago.estado_id || 1,
          notas: pago.notas || "",
          tipo_pago_id: pago.tipo_pago_id ?? null,
        }),
      });

      if (!res.ok) throw new Error("Error al agregar pago");

      const pagoCreado = await res.json();
      const estadoCreado = estados.find((e) => e.id === pagoCreado.estado_id);
      const tipoCreado = tipos.find((t) => t.id === pagoCreado.tipo_pago_id);

      // ✅ Agregar pago al contrato correspondiente
      setData((prev) =>
        prev.map((c) =>
          c.contrato_id === contratoId
            ? {
                ...c,
                pagos: [
                  ...c.pagos,
                  {
                    ...pagoCreado,
                    estados_pago: estadoCreado
                      ? { id: estadoCreado.id, nombre: estadoCreado.nombre }
                      : { id: 1, nombre: "Pendiente" },
                    tipos_pago: tipoCreado
                      ? { id: tipoCreado.id, nombre: tipoCreado.nombre }
                      : undefined,
                  },
                ],
              }
            : c
        )
      );

      // ✅ Limpiar solo el formulario de ese contrato
      setNuevoPago((prev) => ({ ...prev, [contratoId]: {} }));

      // cerrar modal si estaba abierto
      setModalOpen(false);
      setModalContratoId(null);
      setModalForm({});
    } catch (error: any) {
      console.error("Error en handleAgregarPago:", error);
      alert("Error al agregar el pago: " + (error.message || "desconocido"));
    }
  };

  const openModalForContrato = (contratoId: number) => {
    const availableForContrato = tipos.filter(
      (t) => !t.contrato_id || t.contrato_id === contratoId
    );
    setModalTipos(availableForContrato);
    setModalForm(nuevoPago[contratoId] ?? {});
    setModalContratoId(contratoId);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setModalContratoId(null);
    setModalForm({});
  };

  // 🔹 Editar pago existente (MEJORA: merge original + cambios)
  const handleGuardarEdicion = async (pagoId: number, contratoId: number) => {
    const cambios = editandoPago[pagoId];

    // Si no hay cambios, salir
    if (!cambios || Object.keys(cambios).length === 0) {
      alert("No se detectaron cambios para guardar");
      return;
    }

    // Buscar el pago original dentro del estado "data"
    const contrato = data.find((c) => c.contrato_id === contratoId);
    const pagoOriginal = contrato?.pagos.find((p) => p.id === pagoId);

    if (!pagoOriginal) {
      alert("Pago original no encontrado en el cliente");
      return;
    }

    // Construir el payload combinando original + cambios
    // Aseguramos que estado_id exista: prioridad -> cambios.estado_id -> pagoOriginal.estado_id -> pagoOriginal.estados_pago?.id
    const payload: any = {
      // valores base (tomados del original)
      periodo: pagoOriginal.periodo,
      fecha_pago: pagoOriginal.fecha_pago || null,
      monto_esperado: pagoOriginal.monto_esperado,
      monto_pagado: pagoOriginal.monto_pagado ?? 0,
      metodo: pagoOriginal.metodo,
      estado_id: pagoOriginal.estado_id ?? pagoOriginal.estados_pago?.id ?? 1,
      notas: pagoOriginal.notas ?? "",
      tipo_pago_id: pagoOriginal.tipo_pago_id ?? pagoOriginal.tipos_pago?.id ?? null,
      // sobrescribir con los campos editados
      ...cambios,
    };

    // Normalizaciones opcionales: si vienen strings en campos numéricos, convertir
    if (payload.monto_esperado !== undefined) {
      payload.monto_esperado = Number(payload.monto_esperado);
    }
    if (payload.monto_pagado !== undefined) {
      payload.monto_pagado = Number(payload.monto_pagado);
    }
    if (payload.estado_id !== undefined) {
      payload.estado_id = Number(payload.estado_id);
    }
    if (payload.tipo_pago_id !== undefined) {
      payload.tipo_pago_id = payload.tipo_pago_id === null ? null : Number(payload.tipo_pago_id);
    }

    try {
      const res = await fetch(`${API_URL}/api/pagos/${pagoId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Error al actualizar pago: ${res.status} ${text}`);
      }

      const actualizado = await res.json();
      // ✅ Buscar el nombre del estado actualizado
      const estadoActualizado = estados.find(
        (e) => e.id === actualizado.estado_id
      );

       const tipoActualizado = tipos.find((t) => t.id === actualizado.tipo_pago_id);

      // Actualizar estado local (merge actualizado)
      setData((prev) =>
        prev.map((c) =>
          c.contrato_id === contratoId
            ? {
                ...c,
                pagos: c.pagos.map((p) =>
                  p.id === pagoId
                    ? {
                        ...p,
                        ...actualizado,
                        estado_id: actualizado.estado_id,
                        estados_pago: estadoActualizado
                          ? {
                              id: estadoActualizado.id,
                              nombre: estadoActualizado.nombre,
                            }
                          : p.estados_pago,
                           tipo_pago_id: actualizado.tipo_pago_id,
                        tipos_pago: tipoActualizado
                          ? { id: tipoActualizado.id, nombre: tipoActualizado.nombre }
                          : p.tipos_pago,
                      }
                    : p
                ),
              }
            : c
        )
      );

      // Limpiar cambios locales del pago
      setEditandoPago((prev) => ({ ...prev, [pagoId]: {} }));
    } catch (err: any) {
      console.error("Error en handleGuardarEdicion:", err);
      alert("Error al actualizar pago: " + (err.message || "desconocido"));
    }
  };

  // 🔹 Eliminar pago
  const handleEliminarPago = async (pagoId: number, contratoId: number) => {
    if (!confirm("¿Seguro que deseas eliminar este pago?")) return;
    const res = await fetch(`${API_URL}/api/pagos/${pagoId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setData((prev) =>
        prev.map((c) =>
          c.contrato_id === contratoId
            ? { ...c, pagos: c.pagos.filter((p) => p.id !== pagoId) }
            : c
        )
      );
    } else {
      alert("Error al eliminar pago");
    }
  };

  // Función para obtener el color segun el estado
  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case "Pagado":
        return "bg-green-100 text-green-800 border-green-300";
      case "Pendiente":
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "Vencido":
        return "bg-red-100 text-red-800 border-red-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
    }
  };

  if (loading)
    return <p className="text-center mt-10 text-gray-500">Cargando pagos...</p>;

  return (
    <div className="max-w-6xl mx-auto mt-10">
      <h1 className="text-2xl font-bold mb-6 text-primary">
        Pagos por Contrato
      </h1>
      <div className="space-y-3">
        {data.map((contrato) => {
          const isOpen = openAccordion === String(contrato.contrato_id);
          const contratoId = contrato.contrato_id;

          // tipos aplicables a este contrato (si tipos tienen contrato_id nullable)
          // Priorizar los tipos esperados: alquiler, mantenimiento, luz
          const expectedOrder = ["alquiler", "mantenimiento", "luz"];
          const availableForContrato = tipos.filter(
            (t) => !t.contrato_id || t.contrato_id === contratoId
          );

          const tiposForContrato = [
            // tomar en el orden esperado si existen
            ...expectedOrder
              .map((name) =>
                availableForContrato.find((t) => t.nombre.toLowerCase() === name)
              )
              .filter(Boolean) as TipoPago[],
            // luego agregar el resto que no estén en la lista esperada
            ...availableForContrato.filter(
              (t) => !expectedOrder.includes(t.nombre.toLowerCase())
            ),
          ];

          const activeTipo = activeTipoTab[contratoId] ?? "all";

          // Filtrar pagos por tipo seleccionado
          const pagosFiltrados = contrato.pagos.filter((p) =>
            activeTipo === "all"
              ? true
              : (p.tipo_pago_id ?? p.tipos_pago?.id) === activeTipo
          );

          return (
            <div
              key={contrato.contrato_id}
              className="border rounded-lg overflow-hidden shadow-sm bg-white"
            >
              {/* 🔹 Cabecera del acordeón */}
              <button
                onClick={() =>
                  setOpenAccordion(
                    isOpen ? undefined : String(contrato.contrato_id)
                  )
                }
                className={`w-full text-left px-4 py-3 font-semibold flex justify-between items-center transition-colors ${
                  isOpen
                    ? "bg-primary/10 text-primary"
                    : "bg-gray-50 hover:bg-gray-100"
                }`}
              >
                <span>
                  Contrato #{contrato.contrato_id} — {contrato.inquilino} (
                  {contrato.departamento})
                </span>
                <motion.span
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  className="text-gray-500"
                >
                  ▼
                </motion.span>
              </button>

              {/* 🔹 Contenido animado */}
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="p-4">
                      {/* 🔹 Formulario para nuevo pago */}
                      <div className="sticky top-0 z-20 bg-white border-b p-3 flex items-center justify-between gap-3 rounded-t-md shadow-md">
                        {/* Tabs a la izquierda */}
                        <div className="flex-1 min-w-0">
                          <div
                            role="tablist"
                            aria-label={`Tipos de pago contrato ${contratoId}`}
                            className="flex gap-2 items-center overflow-x-auto flex-nowrap pb-1 -mx-3 px-3"
                          >
                            {/* Tab 'Todos' con contador */}
                            {(() => {
                              const total = contrato.pagos.length;
                              const active = activeTipo === "all";
                              return (
                                <button
                                  role="tab"
                                  aria-selected={active}
                                  onClick={() =>
                                    setActiveTipoTab((prev) => ({ ...prev, [contratoId]: "all" }))
                                  }
                                  className={cn(
                                    "flex items-center gap-2 min-w-[96px] px-3 py-1 rounded-full text-sm transition-shadow duration-150",
                                    active ? "bg-primary/10 text-primary shadow" : "bg-white text-gray-700 border"
                                  )}
                                >
                                  <DollarSign className={cn("w-4 h-4", active ? "text-primary" : "text-gray-400")} />
                                  <span className="font-medium">Todos</span>
                                  <span className="inline-flex items-center justify-center bg-gray-100 text-gray-700 text-xs rounded-full px-2 py-0.5">
                                    {total}
                                  </span>
                                </button>
                              );
                            })()}

                            {tiposForContrato.map((t) => {
                              const count = contrato.pagos.filter(
                                (p) => (p.tipo_pago_id ?? p.tipos_pago?.id) === t.id
                              ).length;
                              const active = activeTipo === t.id;

                              // seleccionar icono según nombre
                              const icon = (() => {
                                const name = t.nombre.toLowerCase();
                                if (name.includes("alquiler") || name.includes("renta")) return Home;
                                if (name.includes("mantenimiento") || name.includes("manto") || name.includes("mant")) return Wrench;
                                if (name.includes("luz") || name.includes("electric")) return Zap;
                                return Home;
                              })();

                              const Icon = icon as any;

                              return (
                                <button
                                  key={t.id}
                                  role="tab"
                                  aria-selected={active}
                                  onClick={() =>
                                    setActiveTipoTab((prev) => ({ ...prev, [contratoId]: t.id }))
                                  }
                                  className={cn(
                                    "flex items-center gap-2 min-w-[96px] px-3 py-1 rounded-full text-sm transition-shadow duration-150",
                                    active ? "bg-primary/10 text-primary shadow" : "bg-white text-gray-700 border"
                                  )}
                                >
                                  <Icon className={cn("w-4 h-4", active ? "text-primary" : "text-gray-400")} />
                                  <span className="capitalize">{t.nombre}</span>
                                  <span className="inline-flex items-center justify-center bg-gray-100 text-gray-700 text-xs rounded-full px-2 py-0.5">
                                    {count}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Botón a la derecha, alineado con las tabs */}
                        <div className="flex-shrink-0">
                          <Button
                            onClick={() => openModalForContrato(contratoId)}
                            className="bg-primary text-white"
                          >
                            ➕ Nuevo pago
                          </Button>
                        </div>
                      </div>

                      {/* 🔹 Tabla de pagos */}
                     <div className="overflow-x-auto max-h-[400px] overflow-y-auto border rounded-b-md relative mt-3">
                        <table className="w-full text-sm text-left border-collapse">
                          <thead className="bg-gray-100 sticky top-0 z-10 shadow-sm">
                            <tr>
                              <th className="p-2 border-b">Periodo</th>
                              <th className="p-2 border-b">Fecha de Pago</th>
                              <th className="p-2 border-b">Monto</th>
                              <th className="p-2 border-b">Tipo</th>
                              <th className="p-2 border-b">Estado</th>
                              <th className="p-2 border-b">Acciones</th>
                            </tr>
                          </thead>
                          <tbody>
                            {pagosFiltrados.map((p) => {
                              const cambios = editandoPago[p.id] || {};
                              const tieneCambios =
                                Object.keys(cambios).length > 0;

                              return (
                                <tr
                                  key={p.id}
                                  className="border-t hover:bg-gray-50"
                                >
                                  <td className="p-2">
                                    <DatePicker
                                      selected={
                                        parseISOToLocalDate(
                                          editandoPago[p.id]?.periodo as
                                            | string
                                            | undefined
                                        ) || parseISOToLocalDate(p.periodo)
                                      }
                                      onChange={(date) => {
                                        if (!date) return;
                                        const localDate = new Date(
                                          date.getFullYear(),
                                          date.getMonth(),
                                          1
                                        );
                                        const periodoISO = formatDateToISO(
                                          localDate
                                        );

                                        setEditandoPago((prev) => ({
                                          ...prev,
                                          [p.id]: {
                                            ...prev[p.id],
                                            periodo: periodoISO,
                                          },
                                        }));
                                      }}
                                      dateFormat="MMMM yyyy"
                                      showMonthYearPicker
                                      locale={es}
                                      className="border rounded-md px-2 py-1 text-sm w-[150px]"
                                    />
                                  </td>

                                  <td className="p-2">
                                    <Input
                                      type="date"
                                      defaultValue={p.fecha_pago?.slice(0,10) || ""}
                                      onChange={(e) =>
                                        setEditandoPago((prev) => ({
                                          ...prev,
                                          [p.id]: {
                                            ...prev[p.id],
                                            fecha_pago: e.target.value},
                                        }))
                                      }
                                    />
                                  </td>

                                  <td className="p-2">
                                    <Input
                                      type="number"
                                      defaultValue={p.monto_pagado}
                                      onChange={(e) =>
                                        setEditandoPago((prev) => ({
                                          ...prev,
                                          [p.id]: {
                                            ...prev[p.id],
                                            monto_pagado: parseFloat(
                                              e.target.value
                                            ),
                                          },
                                        }))
                                      }
                                    />
                                  </td>

                                  {/* Tipo editable */}
                                  <td className="p-2">
                                    {(() => {
                                      const tipoPagoSeleccionadoId =
                                        editandoPago[p.id]?.tipo_pago_id ??
                                        p.tipos_pago?.id;

                                      const tipoPagoSeleccionado = tiposForContrato.find(
                                        (e) => e.id === tipoPagoSeleccionadoId
                                      );

                                      return (
                                        <Select
                                          value={String(tipoPagoSeleccionadoId)}
                                          onValueChange={(value) =>
                                            setEditandoPago((prev) => ({
                                              ...prev,
                                              [p.id]: {
                                                ...prev[p.id],
                                                tipo_pago_id: parseInt(value),
                                              },
                                            }))
                                          }
                                        >
                                          <SelectTrigger
                                            className={cn(
                                              "w-[180px] border rounded-md text-sm font-medium transition-all duration-300",
                                            )}
                                          >
                                            <SelectValue placeholder="Seleccionar tipo">
                                              {tipoPagoSeleccionado?.nombre || "Seleccionar tipo"}
                                            </SelectValue>
                                          </SelectTrigger>

                                          <SelectContent>
                                            {tiposForContrato.map((tipo) => (
                                              <SelectItem
                                                key={tipo.id}
                                                value={String(tipo.id)}                                               
                                              >
                                                {tipo.nombre}
                                              </SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                      );
                                    })()}                                    
                                  </td>

                                  {/* 🔹 Estado editable */}
                                  <td className="p-2">
                                    {(() => {
                                      const estadoSeleccionadoId =
                                        editandoPago[p.id]?.estado_id ??
                                        p.estados_pago?.id;

                                      const estadoSeleccionado = estados.find(
                                        (e) => e.id === estadoSeleccionadoId
                                      );

                                      return (
                                        <Select
                                          value={String(estadoSeleccionadoId)}
                                          onValueChange={(value) =>
                                            setEditandoPago((prev) => ({
                                              ...prev,
                                              [p.id]: {
                                                ...prev[p.id],
                                                estado_id: parseInt(value),
                                              },
                                            }))
                                          }
                                        >
                                          <SelectTrigger
                                            className={cn(
                                              "w-[180px] border rounded-md text-sm font-medium transition-all duration-300",
                                              getEstadoColor(
                                                estadoSeleccionado?.nombre || ""
                                              )
                                            )}
                                          >
                                            <SelectValue placeholder="Estado">
                                              {estadoSeleccionado?.nombre ||
                                                "Seleccionar"}
                                            </SelectValue>
                                          </SelectTrigger>

                                          <SelectContent>
                                            {estados.map((estado) => (
                                              <SelectItem
                                                key={estado.id}
                                                value={String(estado.id)}
                                                className={cn(
                                                  "cursor-pointer",
                                                  getEstadoColor(estado.nombre)
                                                )}
                                              >
                                                {estado.nombre}
                                              </SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                      );
                                    })()}
                                  </td>

                                  <td className="p-2 space-x-2">
                                    <Button
                                      size="sm"
                                      disabled={!tieneCambios} // 🔹 Se desactiva si no hay cambios
                                      className={
                                        tieneCambios
                                          ? "opacity-100"
                                          : "opacity-50 cursor-not-allowed"
                                      }
                                      onClick={() =>
                                        handleGuardarEdicion(
                                          p.id,
                                          contrato.contrato_id
                                        )
                                      }
                                    >
                                      💾
                                    </Button>

                                    <Button
                                      size="sm"
                                      variant="destructive"
                                      onClick={() =>
                                        handleEliminarPago(
                                          p.id,
                                          contrato.contrato_id
                                        )
                                      }
                                    >
                                      🗑️
                                    </Button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
        {/* Modal para agregar nuevo pago (único, fuera del map) */}
        {modalOpen && modalContratoId !== null && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
          >
            <div className="absolute inset-0 bg-black/40" />

            <div ref={modalRef} className="relative bg-white rounded-lg shadow-lg w-full max-w-lg p-6 z-10">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Agregar pago</h3>
                <button
                  onClick={closeModal}
                  aria-label="Cerrar modal"
                  className="text-gray-500 hover:text-gray-700"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <DatePicker
                  selected={parseISOToLocalDate(modalForm.periodo as string)}
                  onChange={(date) => {
                    if (!date) return;
                    const localDate = new Date(date.getFullYear(), date.getMonth(), 1);
                    setModalForm((prev) => ({ ...prev, periodo: formatDateToISO(localDate) }));
                  }}
                  dateFormat="MMMM yyyy"
                  showMonthYearPicker
                  locale={es}
                  placeholderText="Periodo"
                  className="border rounded-md px-2 py-1 w-full"
                />

                <Input
                  type="date"
                  value={modalForm.fecha_pago || ""}
                  onChange={(e) => setModalForm((prev) => ({ ...prev, fecha_pago: e.target.value }))}
                  placeholder="Fecha de pago"
                />

                <Input
                  type="number"
                  value={modalForm.monto_pagado ?? ""}
                  onChange={(e) => setModalForm((prev) => ({ ...prev, monto_pagado: parseFloat(e.target.value) }))}
                  placeholder="Monto"
                />

                <Select
                  value={modalForm.estado_id ? String(modalForm.estado_id) : ""}
                  onValueChange={(value) => setModalForm((prev) => ({ ...prev, estado_id: value ? parseInt(value) : undefined }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Estado" />
                  </SelectTrigger>
                  <SelectContent>
                    {estados.map((estado) => (
                      <SelectItem key={estado.id} value={String(estado.id)}>
                        {estado.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={modalForm.tipo_pago_id ? String(modalForm.tipo_pago_id) : ""}
                  onValueChange={(value) => setModalForm((prev) => ({ ...prev, tipo_pago_id: value ? parseInt(value) : undefined }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Tipo de pago" />
                  </SelectTrigger>
                  <SelectContent>
                    {modalTipos.map((tipo) => (
                      <SelectItem key={tipo.id} value={String(tipo.id)}>
                        {tipo.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex justify-end gap-2 mt-2">
                  <Button variant="ghost" onClick={closeModal} className="text-gray-600">
                    Cancelar
                  </Button>
                  <Button
                    onClick={() => {
                      if (modalContratoId) handleAgregarPago(modalContratoId, modalForm);
                    }}
                    className="bg-primary text-white"
                  >
                    Guardar
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
