import React, { useEffect } from "react";
import { X, FileText } from "lucide-react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { es } from "date-fns/locale";
import { Button } from "../ui/button";
import { parseISOToDateObject, formatFileSize, getFileNameFromUrl, isSafeUrl } from "../../lib/pagos-utils";

interface EstadoPago {
  id: number;
  nombre: string;
}

interface TipoPago {
  id: number;
  nombre: string;
}

interface FormData {
  periodo: string;
  fecha_pago: string;
  monto_esperado: number | string;
  monto_pagado: number | string;
  metodo: string;
  estado_id: number | string;
  notas: string;
  tipo_pago_id: number | string | null;
  comprobante_file?: File;
  comprobante_preview?: string;
  comprobante_url?: string;
  recibo_file?: File;
  recibo_preview?: string;
  recibo_url?: string;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

interface Props {
  isOpen: boolean;
  isEditing: boolean;
  form: FormData;
  errors: FormErrors;
  saving: boolean;
  estados: EstadoPago[];
  tipos: TipoPago[];
  firstInputRef: React.RefObject<HTMLInputElement | null>;
  onClose: () => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  onPeriodoChange?: (date: Date | null) => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>, fileType: "comprobante" | "recibo") => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function PagoFormModal({
  isOpen,
  isEditing,
  form,
  errors,
  saving,
  estados,
  tipos,
  firstInputRef,
  onClose,
  onChange,
  onPeriodoChange,
  onFileChange,
  onSubmit,
}: Props) {
  if (!isOpen) return null;

  // Focus management
  useEffect(() => {
    if (isOpen && firstInputRef.current) {
      requestAnimationFrame(() => {
        firstInputRef.current?.focus();
      });
    }
  }, [isOpen, firstInputRef]);

  // Scroll lock
  useEffect(() => {
    if (isOpen) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      document.body.style.paddingRight = `${scrollbarWidth}px`;
      return () => {
        document.body.style.overflow = "";
        document.body.style.paddingRight = "";
      };
    }
  }, [isOpen]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
         onClick={(e) => {
           if (e.target === e.currentTarget) onClose();
         }}>
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-lg font-semibold">
            {isEditing ? "Editar Pago" : "Nuevo Pago"}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            type="button"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4">
          {/* Grupo 1: Período + Fecha de Pago */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Período */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Período <span className="text-red-400">*</span>
              </label>
              <DatePicker
                selected={parseISOToDateObject(form.periodo)}
                onChange={(date) => {
                  if (onPeriodoChange) {
                    onPeriodoChange(date);
                  }
                }}
                dateFormat="MMMM yyyy"
                showMonthYearPicker
                locale={es}
                placeholderText="Selecciona mes y año"
                className={`mt-1 w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.periodo ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.periodo && (
                <p className="mt-1 text-sm text-red-600">{errors.periodo}</p>
              )}
            </div>

            {/* Fecha de Pago */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Fecha de Pago <span className="text-red-400">*</span>
              </label>
              <input
                ref={firstInputRef}
                type="date"
                name="fecha_pago"
                value={form.fecha_pago}
                onChange={onChange}
                className={`mt-1 w-full px-3 py-2 border rounded-md ${
                  errors.fecha_pago ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.fecha_pago && (
                <p className="mt-1 text-sm text-red-600">{errors.fecha_pago}</p>
              )}
            </div>
          </div>

          {/* Grupo 2: Monto + Tipo de Pago */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Monto */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Monto <span className="text-red-400">*</span>
              </label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-2.5 text-gray-400 font-medium pointer-events-none">S/</span>
                <input
                  type="text"
                  inputMode="decimal"
                  name="monto_pagado"
                  value={form.monto_pagado}
                  onChange={onChange}
                  placeholder="0.00"
                  maxLength={12}
                  className={`w-full pl-8 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.monto_pagado ? "border-red-500" : "border-gray-300"
                  }`}
                />
              </div>
              {errors.monto_pagado && (
                <p className="mt-1 text-sm text-red-600">{errors.monto_pagado}</p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                Máximo 2 decimales
              </p>
            </div>

            {/* Tipo de Pago */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Tipo de Pago <span className="text-red-400">*</span>
              </label>
              <select
                name="tipo_pago_id"
                value={form.tipo_pago_id || ""}
                onChange={onChange}
                className={`mt-1 w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.tipo_pago_id ? "border-red-500" : "border-gray-300"
                }`}
              >
                <option value="">Selecciona tipo...</option>
                {tipos.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
              {errors.tipo_pago_id && (
                <p className="mt-1 text-sm text-red-600">{errors.tipo_pago_id}</p>
              )}
            </div>
          </div>

          {/* Grupo 3: Estado (Ancho Completo) */}
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Estado
            </label>
            <select
              name="estado_id"
              value={form.estado_id}
              onChange={onChange}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {estados.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nombre}
                </option>
              ))}
            </select>
          </div>

          {/* Grupo 4: Notas (Ancho Completo) */}
          <div>
            <div className="flex justify-between items-start">
              <label className="block text-sm font-medium text-gray-700">
                Notas <span className="text-red-400">*</span>
              </label>              
            </div>
            <textarea
              name="notas"
              value={form.notas}
              onChange={onChange}
              rows={3}
              placeholder="Comentarios adicionales..."
              maxLength={200}
              className={`mt-1 w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.notas ? "border-red-500" : "border-gray-300"
              }`}
            />
            {errors.notas && (
              <p className="mt-1 text-sm text-red-600">{errors.notas}</p>
            )}
            <p className="mt-1 text-[11px] text-gray-400">{form.notas.length}/200</p>
          </div>

          {/* Grupo 5: Archivos/Adjuntos */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Adjuntos</h3>
            <p className="text-xs text-gray-500 mb-4">Solo imágenes (JPG, PNG, GIF, WebP) · Máximo 5 MB por archivo</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Recibo de Pago */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Recibo de Pago
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-3 hover:border-blue-500 hover:bg-blue-50 transition-colors bg-white">
                <input
                  id="recibo-input"
                  type="file"
                  accept="image/*"
                  onChange={(e) => onFileChange(e, "recibo")}
                  className="hidden"
                />

                <div className="flex items-center gap-3">
                  <label htmlFor="recibo-input" className="cursor-pointer flex items-center gap-3 flex-1">
                    {/* Preview Area */}
                    <div className="w-16 h-12 flex-shrink-0">
                      {(() => {
                        const file = form.recibo_file as File | undefined;
                        const url = form.recibo_preview || form.recibo_url;

                        if (url && file?.type.startsWith("image/")) {
                          return <img src={url} alt="Recibo" className="w-16 h-12 object-cover rounded" />;
                        }

                        if (url && file?.type === "application/pdf") {
                          return (
                            <div className="w-16 h-12 flex items-center justify-center bg-gray-50 rounded border border-gray-200">
                              <FileText className="w-5 h-5 text-indigo-600" />
                            </div>
                          );
                        }

                        return (
                          <div className="w-16 h-12 flex items-center justify-center bg-gray-100 rounded">
                            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                          </div>
                        );
                      })()}
                    </div>

                    {/* File Info */}
                    <div className="flex-1 ml-2">
                      <div className="text-sm font-medium text-gray-900">
                        {form.recibo_file ? `${form.recibo_file.name} · ${formatFileSize(form.recibo_file.size)}` : getFileNameFromUrl(form.recibo_url) || "Seleccionar recibo"}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">Solo imágenes · máximo 5 MB</div>
                      {(errors as any).recibo_error && (
                        <div className="text-xs text-red-600 mt-1">{(errors as any).recibo_error}</div>
                      )}
                    </div>
                  </label>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {form.recibo_preview ? (
                      <>
                        {isSafeUrl(form.recibo_preview) && (
                          <a
                            href={form.recibo_preview}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 hover:underline"
                          >
                            Abrir
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              if (form.recibo_preview) URL.revokeObjectURL(form.recibo_preview);
                            } catch {}
                            const inp = document.getElementById("recibo-input") as HTMLInputElement | null;
                            if (inp) inp.value = "";
                            onFileChange({ target: { files: null } } as any, "recibo");
                          }}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Remover
                        </button>
                      </>
                    ) : (
                      <label htmlFor="recibo-input" className="text-xs text-blue-600 hover:underline cursor-pointer">
                        Seleccionar
                      </label>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Comprobante de Pago */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Comprobante de Pago
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-3 hover:border-blue-500 hover:bg-blue-50 transition-colors bg-white">
                <input
                  id="comprobante-input"
                  type="file"
                  accept="image/*"
                  onChange={(e) => onFileChange(e, "comprobante")}
                  className="hidden"
                />

                <div className="flex items-center gap-3">
                  <label htmlFor="comprobante-input" className="cursor-pointer flex items-center gap-3 flex-1">
                    {/* Preview Area */}
                    <div className="w-16 h-12 flex-shrink-0">
                      {(() => {
                        const file = form.comprobante_file as File | undefined;
                        const url = form.comprobante_preview || form.comprobante_url;

                        if (url && file?.type.startsWith("image/")) {
                          return <img src={url} alt="Comprobante" className="w-16 h-12 object-cover rounded" />;
                        }

                        if (url && file?.type === "application/pdf") {
                          return (
                            <div className="w-16 h-12 flex items-center justify-center bg-gray-50 rounded border border-gray-200">
                              <FileText className="w-5 h-5 text-indigo-600" />
                            </div>
                          );
                        }

                        return (
                          <div className="w-16 h-12 flex items-center justify-center bg-gray-100 rounded">
                            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                          </div>
                        );
                      })()}
                    </div>

                    {/* File Info */}
                    <div className="flex-1 ml-2">
                      <div className="text-sm font-medium text-gray-900">
                        {form.comprobante_file ? `${form.comprobante_file.name} · ${formatFileSize(form.comprobante_file.size)}` : getFileNameFromUrl(form.comprobante_url) || "Seleccionar comprobante"}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">Solo imágenes · máximo 5 MB</div>
                      {(errors as any).comprobante_error && (
                        <div className="text-xs text-red-600 mt-1">{(errors as any).comprobante_error}</div>
                      )}
                    </div>
                  </label>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {form.comprobante_preview ? (
                      <>
                        {isSafeUrl(form.comprobante_preview) && (
                          <a
                            href={form.comprobante_preview}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 hover:underline"
                          >
                            Abrir
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              if (form.comprobante_preview) URL.revokeObjectURL(form.comprobante_preview);
                            } catch {}
                            const inp = document.getElementById("comprobante-input") as HTMLInputElement | null;
                            if (inp) inp.value = "";
                            onFileChange({ target: { files: null } } as any, "comprobante");
                          }}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Remover
                        </button>
                      </>
                    ) : (
                      <label htmlFor="comprobante-input" className="text-xs text-blue-600 hover:underline cursor-pointer">
                        Seleccionar
                      </label>
                    )}
                  </div>
                </div>
              </div>
            </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {saving ? "Guardando..." : isEditing ? "Actualizar" : "Crear"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
