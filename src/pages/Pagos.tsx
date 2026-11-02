import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../contexts/AuthProvider";
import { usePagosContract } from "../hooks/usePagosContract";
import { usePagosForm } from "../hooks/usePagosForm";
import { PagosContratoCard } from "../components/PagosContratoCard";
import { PagoFormModal } from "../components/modals/PagoFormModal";
import { PagoConfirmModal } from "../components/modals/PagoConfirmModal";
import { PagoDeleteModal } from "../components/modals/PagoDeleteModal";
import { PagoViewModal } from "../components/modals/PagoViewModal";
import { apiFetch } from "../lib/api";
import { getErrorMessage } from "../lib/errors";

interface Pago {
  id: number;
  periodo: string;
  fecha_pago?: string;
  monto_esperado: number;
  monto_pagado?: number;
  metodo: string;
  estado_id?: number;
  estado?: { id: number; nombre: string };
  notas?: string;
  tipo_pago_id?: number;
  tipo_pago?: { id: number; nombre: string };
  comprobante_pago?: string;
  comprobante_url?: string;
  recibo_pago?: string;
  recibo_url?: string;
}

/**
 * Página principal de Pagos
 * Integra: Hook de datos (contratos, estados, tipos) + Hook de formulario
 * Muestra: Cards de contratos con acordeón + Tabs de tipos
 */
export default function Pagos() {
  const { role } = useAuth();
  const writeEnabled = role === "admin" || role === "propietario";

  // =========================================================================
  // HOOKS
  // =========================================================================
  const contract = usePagosContract();
  const form = usePagosForm();

  // =========================================================================
  // LOCAL STATE
  // =========================================================================
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editingContratoId, setEditingContratoId] = useState<number | null>(null);
  const [viewPago, setViewPago] = useState<Pago | null>(null);

  // =========================================================================
  // MODAL CONTROL
  // =========================================================================

  const handleNewPago = (contratoId: number) => {
    setEditingContratoId(contratoId);
    form.openCreate();
  };

  const handleEditPago = (pago: Pago) => {
    // Obtener ID del contrato desde los datos
    const contrato = contract.contratos.find((c) =>
      c.pagos.some((p) => p.id === pago.id)
    );
    if (contrato) {
      setEditingContratoId(contrato.contrato_id);
      form.openEdit(pago);
    }
  };

  const handleDeleteClick = (pagoId: number) => {
    setConfirmDeleteId(pagoId);
  };

  const handleViewPago = (pago: Pago) => {
    setViewPago(pago);
  };

  // =========================================================================
  // DELETE HANDLER
  // =========================================================================

  const handleDelete = async () => {
    if (confirmDeleteId === null) return;

    setDeleting(true);
    try {
      const res = await apiFetch(`/api/pagos/${confirmDeleteId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      // Optimistic update: remove pago
      const contrato = contract.contratos.find((c) =>
        c.pagos.some((p) => p.id === confirmDeleteId)
      );

      if (contrato) {
        contract.deletePagoFromContrato(contrato.contrato_id, confirmDeleteId);
      }

      setConfirmDeleteId(null);
      toast.success("Pago eliminado");
    } catch (e: any) {
      toast.error(getErrorMessage(e, "Error al eliminar pago"));
    } finally {
      setDeleting(false);
    }
  };

  // =========================================================================
  // FORM SUBMISSION
  // =========================================================================

  /**
   * Enriquece un pago con:
   * 1. Objeto de estado completo (desde estadosPago)
   * 2. Objeto de tipo_pago completo (desde tiposPago)
   * 3. URLs normalizadas y absolutas para archivos
   */
  const enrichPagoWithEstado = (pago: Pago): Pago => {
    // Primero normalizar URLs
    let enriched = contract.normalizePago(pago);
    
    // Enriquecer con estado si falta
    if (enriched.estado_id && !enriched.estado) {
      const estadoObj = contract.estadosPago.find((e) => e.id === enriched.estado_id);
      if (estadoObj) {
        enriched = {
          ...enriched,
          estado: estadoObj,
        };
      }
    }
    
    // Enriquecer con tipo_pago si falta
    if (enriched.tipo_pago_id && !enriched.tipo_pago) {
      const tipoObj = contract.tiposPago.find((t) => t.id === enriched.tipo_pago_id);
      if (tipoObj) {
        enriched = {
          ...enriched,
          tipo_pago: tipoObj,
        };
      }
    }
    
    return enriched;
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const result = await form.handleSubmit(e);

    // Si es UPDATE, actualizar datos locales
    if (form.editingId && result) {
      const enriched = enrichPagoWithEstado(result);
      const contrato = contract.contratos.find((c) =>
        c.pagos.some((p) => p.id === form.editingId)
      );
      if (contrato) {
        contract.updatePagoInContrato(contrato.contrato_id, form.editingId, enriched);
      }
    }
  };

  /**
   * Confirma creación de pago
   */
  const handleConfirmCreate = async () => {
    if (editingContratoId === null) return;

    const created = await form.confirmSubmit(editingContratoId);
    if (created) {
      // Enriquecer con estado antes de agregar
      const enriched = enrichPagoWithEstado(created);
      // Optimistic update: agregar pago
      contract.addPagoToContrato(editingContratoId, enriched);
    }
  };

  // =========================================================================
  // SCROLL LOCK & ESC HANDLER
  // =========================================================================

  // Scroll lock cuando modales están abiertos
  useEffect(() => {
    const isAnyModalOpen =
      form.modalOpen || form.showConfirmCreate || confirmDeleteId !== null || viewPago !== null;

    if (isAnyModalOpen) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      document.body.style.paddingRight = `${scrollbarWidth}px`;
      return () => {
        document.body.style.overflow = "";
        document.body.style.paddingRight = "";
      };
    }
  }, [form.modalOpen, form.showConfirmCreate, confirmDeleteId, viewPago]);

  // ESC handler: View → Delete → Confirm → Form
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (viewPago !== null) {
          setViewPago(null);
        } else if (confirmDeleteId !== null) {
          setConfirmDeleteId(null);
        } else if (form.showConfirmCreate) {
          form.setShowConfirmCreate(false);
        } else if (form.modalOpen) {
          form.closeModal();
        }
      }
    };

    if (form.modalOpen || form.showConfirmCreate || confirmDeleteId !== null || viewPago !== null) {
      window.addEventListener("keydown", handleEsc);
      return () => window.removeEventListener("keydown", handleEsc);
    }
  }, [form.modalOpen, form.showConfirmCreate, confirmDeleteId, viewPago, form]);

  // =========================================================================
  // RENDER
  // =========================================================================

  if (contract.loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <p className="text-gray-500">Cargando pagos...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Pagos</h1>
          <p className="text-sm text-gray-500 mt-1">
            Seguimiento y gestión de pagos de alquiler
          </p>
        </div>
      </div>

      {/* Error Alert */}
      {contract.error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">{contract.error}</p>
        </div>
      )}

      {/* Contratos con Pagos */}
      <div className="space-y-4">
        {contract.contratos.length === 0 ? (
          <div className="flex justify-center items-center py-12 bg-gray-50 rounded-lg">
            <p className="text-gray-500">No hay contratos con pagos</p>
          </div>
        ) : (
          contract.contratos.map((contrato) => {
            const isOpen = contract.isAccordionOpen(contrato.contrato_id);
            const activeTipo = contract.getActiveTipo(contrato.contrato_id);
            const availableTipos = contract.getAvailableTiposForContrato(
              contrato.contrato_id
            );
            const filteredPagos = contract.getFilteredPagos(
              contrato.contrato_id,
              contrato.pagos
            );

            return (
              <PagosContratoCard
                key={contrato.contrato_id}
                contrato={contrato}
                isOpen={isOpen}
                onToggle={() => contract.toggleAccordion(contrato.contrato_id)}
                activeTipo={activeTipo}
                onSetActiveTipo={(tipoId) =>
                  contract.setActiveTipo(contrato.contrato_id, tipoId)
                }
                availableTipos={availableTipos}
                filteredPagos={filteredPagos}
                writeEnabled={writeEnabled}
                onNewPago={() => handleNewPago(contrato.contrato_id)}
                onEditPago={handleEditPago}
                onDeletePago={handleDeleteClick}
                onViewPago={handleViewPago}
              />
            );
          })
        )}
      </div>

      {/* Modales */}
      <PagoFormModal
        isOpen={form.modalOpen}
        isEditing={form.editingId !== null}
        form={form.form}
        errors={form.errors}
        saving={form.saving}
        estados={contract.estadosPago}
        tipos={contract.tiposPago}
        firstInputRef={form.firstInputRef}
        onClose={form.closeModal}
        onChange={form.handleChange}
        onPeriodoChange={form.handlePeriodoChange}
        onFileChange={form.handleFileChange}
        onSubmit={handleFormSubmit}
      />

      <PagoConfirmModal
        isOpen={form.showConfirmCreate}
        saving={form.saving}
        periodo={form.form.periodo}
        fecha_pago={form.form.fecha_pago}
        monto_pagado={form.form.monto_pagado}
        estado={contract.estadosPago.find(
          (e) => e.id === Number(form.form.estado_id)
        )?.nombre}
        tipo_pago={contract.tiposPago.find(
          (t) => t.id === Number(form.form.tipo_pago_id)
        )?.nombre}
        onConfirm={handleConfirmCreate}
        onCancel={() => form.setShowConfirmCreate(false)}
      />

      <PagoDeleteModal
        isOpen={confirmDeleteId !== null}
        deleting={deleting}
        periodo={
          contract.contratos
            .flatMap((c) => c.pagos)
            .find((p) => p.id === confirmDeleteId)?.periodo
        }
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteId(null)}
      />

      <PagoViewModal
        isOpen={viewPago !== null}
        pago={viewPago}
        onClose={() => setViewPago(null)}
      />
    </div>
  );
}