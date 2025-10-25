import { useEffect, useState } from "react";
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
import { XCircle } from "lucide-react";
import DatePicker from "react-datepicker";
import { es } from "date-fns/locale";

interface EstadoPago {
  id: number;
  nombre: string;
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

  const API_URL = "http://localhost:4000";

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

  // 🔹 Agregar nuevo pago
  const handleAgregarPago = async (contratoId: number) => {
    const pago = nuevoPago[contratoId];
    pago.monto_esperado = 1000;
    
    if (!pago?.periodo || !pago?.monto_pagado || !pago?.fecha_pago) {
      alert("Completa al menos periodo, monto pagado o fecha de pago");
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
        }),
      });

      if (!res.ok) throw new Error("Error al agregar pago");

      const pagoCreado = await res.json();
      const estadoCreado = estados.find((e) => e.id === pagoCreado.estado_id);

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
                  },
                ],
              }
            : c
        )
      );

      // ✅ Limpiar solo el formulario de ese contrato
      setNuevoPago((prev) => ({ ...prev, [contratoId]: {} }));
    } catch (error: any) {
      console.error("Error en handleAgregarPago:", error);
      alert("Error al agregar el pago: " + (error.message || "desconocido"));
    }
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
                      <div className="sticky top-0 z-20 bg-white border-b p-3 flex justify-between items-center rounded-t-md shadow-md">
                        <h3 className="font-semibold text-gray-700">
                          Agregar nuevo pago
                        </h3>

                        <div className="flex gap-2 flex-wrap">
                          <DatePicker
                            selected={
                              parseISOToLocalDate(
                                nuevoPago[contrato.contrato_id]?.periodo as
                                  | string
                                  | undefined
                              )
                            }
                            onChange={(date) => {
                              if (!date) return;
                              // Normalizar al primer dia del mes en local
                              const localDate = new Date(
                                date.getFullYear(),
                                date.getMonth(),
                                1
                              );
                              const periodoISO = formatDateToISO(localDate);

                              setNuevoPago((prev) => ({
                                ...prev,
                                [contrato.contrato_id]: {
                                  ...prev[contrato.contrato_id],
                                  periodo: periodoISO,
                                },
                              }));
                            }}
                            dateFormat="MMMM yyyy"
                            showMonthYearPicker
                            locale={es}
                            placeholderText="Periodo"
                            className="border rounded-md px-2 py-1 relative w-[180px]"
                          />

                          <Input
                            type="date"
                            placeholder="Fecha de Pago"
                            className="w-30"
                            value={
                              nuevoPago[contrato.contrato_id]?.fecha_pago || ""
                            }
                            onChange={(e) =>
                              setNuevoPago((prev) => ({
                                ...prev,
                                [contrato.contrato_id]: {
                                  ...prev[contrato.contrato_id],
                                  fecha_pago: e.target.value,
                                },
                              }))
                            }
                          />

                          <Input
                            type="number"
                            placeholder="Monto pagado"
                            className="w-30"
                            value={
                              nuevoPago[contrato.contrato_id]?.monto_pagado ||
                              ""
                            }
                            onChange={(e) =>
                              setNuevoPago((prev) => ({
                                ...prev,
                                [contrato.contrato_id]: {
                                  ...prev[contrato.contrato_id],
                                  monto_pagado: parseFloat(e.target.value),
                                },
                              }))
                            }
                          />
                          <div className="relative w-[180px]">
                            <Select
                              value={
                                nuevoPago[contrato.contrato_id]?.estado_id
                                  ? String(
                                      nuevoPago[contrato.contrato_id]?.estado_id
                                    )
                                  : ""
                              }
                              onValueChange={(value) =>
                                setNuevoPago((prev) => ({
                                  ...prev,
                                  [contrato.contrato_id]: {
                                    ...prev[contrato.contrato_id],
                                    estado_id: value
                                      ? parseInt(value)
                                      : undefined,
                                  },
                                }))
                              }
                            >
                              <SelectTrigger
                                className={cn(
                                  "w-full border rounded-md text-sm font-medium transition-all duration-300 pr-6",
                                  nuevoPago[contrato.contrato_id]?.estado_id
                                    ? getEstadoColor(
                                        estados.find(
                                          (e) =>
                                            e.id ===
                                            nuevoPago[contrato.contrato_id]
                                              ?.estado_id
                                        )?.nombre || ""
                                      )
                                    : "border-gray-300 text-gray-400"
                                )}
                              >
                                <SelectValue placeholder="Seleccionar estado" />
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

                            {/* Botón X fuera del SelectTrigger */}
                            {nuevoPago[contrato.contrato_id]?.estado_id && (
                              <button
                                type="button"
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 transition-colors"
                                title="Limpiar estado"
                                onClick={(e) => {
                                  e.stopPropagation(); // ✅ evita que se abra el select
                                  e.preventDefault();
                                  setNuevoPago((prev) => {
                                    const copy = { ...prev };
                                    const form = {
                                      ...(copy[contrato.contrato_id] || {}),
                                    };
                                    delete form.estado_id;
                                    copy[contrato.contrato_id] = { ...form };
                                    return copy;
                                  });
                                }}
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          <Button
                            onClick={() =>
                              handleAgregarPago(contrato.contrato_id)
                            }
                            className="bg-primary text-white"
                          >
                            ➕ Agregar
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
                              <th className="p-2 border-b">Monto Pagado</th>
                              <th className="p-2 border-b">Estado</th>
                              <th className="p-2 border-b">Acciones</th>
                            </tr>
                          </thead>
                          <tbody>
                            {contrato.pagos.map((p) => {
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

                                  {/* 🔹 Estado editable */}
                                  <td className="p-2">
                                    {/* Obtener estado actual (el seleccionado o el original) */}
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
                                            <SelectValue placeholder="Seleccionar estado">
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
      </div>
    </div>
  );
}
