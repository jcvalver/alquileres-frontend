import { ChevronDown, Plus } from "lucide-react";
import { Button } from "./ui/button";
import { PagosTable } from "./PagosTable";

interface Pago {
  id: number;
  periodo: string;
  fecha_pago?: string;
  monto_esperado: number;
  monto_pagado?: number;
  metodo: string;
  estado?: { id: number; nombre: string };
  estado_id?: number;
  notas?: string;
  tipo_pago_id?: number;
  tipo_pago?: { id: number; nombre: string };
  comprobante_pago?: string;
  comprobante_url?: string;
  recibo_pago?: string;
  recibo_url?: string;
}

interface TipoPago {
  id: number;
  nombre: string;
}

interface ContratoPagos {
  contrato_id: number;
  inquilino: string;
  departamento: string;
  estado_contrato?: { nombre?: string | null };
  pagos: Pago[];
}

interface Props {
  contrato: ContratoPagos;
  isOpen: boolean;
  onToggle: () => void;
  activeTipo: number | "all";
  onSetActiveTipo: (tipoId: number | "all") => void;
  availableTipos: TipoPago[];
  filteredPagos: Pago[];
  writeEnabled: boolean;
  onNewPago: () => void;
  onEditPago: (pago: Pago) => void;
  onDeletePago: (pagoId: number) => void;
  onViewPago: (pago: Pago) => void;
}

/**
 * Card para un contrato con acordeón y tabs de tipos de pago
 */
export function PagosContratoCard({
  contrato,
  isOpen,
  onToggle,
  activeTipo,
  onSetActiveTipo,
  availableTipos,
  filteredPagos,
  writeEnabled,
  onNewPago,
  onEditPago,
  onDeletePago,
  onViewPago,
}: Props) {
  // Calcula resumen: total pagado
  const totalPagado = contrato.pagos.reduce((sum, p) => sum + (Number(p.monto_pagado) || 0), 0);

  return (
    <div className="border rounded-lg overflow-hidden bg-white hover:shadow-md transition-shadow">
      {/* Header - Acordeón */}
      <button
        onClick={onToggle}
        className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors border-b"
      >
        <div className="flex-1 text-left">
          <div className="flex items-center gap-3">
            <ChevronDown
              className={`w-5 h-5 text-gray-500 transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            />
            <div>
              <p className="font-semibold text-gray-900">
                Contrato #C-{String(contrato.contrato_id).padStart(5, '0')} — {contrato.inquilino}
              </p>
              <p className="text-sm text-gray-500">
                {contrato.departamento} • Estado: {contrato.estado_contrato?.nombre || "—"}
              </p>
            </div>
          </div>
        </div>

        {/* Resumen */}
        <div className="text-right ml-4 hidden sm:block">
          <p className="text-sm text-gray-700">
            <span className="font-medium">Pagado Total:</span>{" "}
            <span className="text-blue-600 font-semibold">S/ {totalPagado.toFixed(2)}</span>
          </p>
        </div>
      </button>

      {/* Content - Tabs + Table */}
      {isOpen && (
        <div className="border-t">
          {/* Tabs de tipos de pago */}
          <div className="px-6 py-3 border-b flex flex-wrap gap-2 bg-gray-50">
            <button
              onClick={() => onSetActiveTipo("all")}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                activeTipo === "all"
                  ? "bg-primary text-white"
                  : "bg-white text-gray-700 hover:bg-gray-200 border"
              }`}
            >
              Todos ({contrato.pagos.length})
            </button>

            {availableTipos.map((tipo) => {
              const count = contrato.pagos.filter(
                (p) => (p.tipo_pago_id ?? p.tipo_pago?.id) === tipo.id
              ).length;
              return (
                <button
                  key={tipo.id}
                  onClick={() => onSetActiveTipo(tipo.id)}
                  className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                    activeTipo === tipo.id
                      ? "bg-primary text-white"
                      : "bg-white text-gray-700 hover:bg-gray-200 border"
                  }`}
                >
                  {tipo.nombre} ({count})
                </button>
              );
            })}

            {writeEnabled && (
              <div className="ml-auto">
                <Button
                  size="sm"
                  onClick={onNewPago}
                  className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm hover:shadow transition-all"
                >
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
              <Plus size={14} />
            </span>
                  Nuevo
                </Button>
              </div>
            )}
          </div>

          {/* Tabla de pagos filtrados */}
          <div className="p-6">
            <PagosTable
              pagos={filteredPagos}
              loading={false}
              writeEnabled={writeEnabled}
              onEdit={onEditPago}
              onDelete={onDeletePago}
              onView={onViewPago}
            />
          </div>
        </div>
      )}
    </div>
  );
}
