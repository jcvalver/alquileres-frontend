import { z } from "zod";
import { BR } from "../config/business-rules";

// Helper to escape special chars for RegExp character class
const escapeForCharClass = (s: string) => s.replace(/[-\\\]{}()*+?.,\\^$|#\s]/g, (c) => `\\${c}`);

// ============================== USUARIO ==============================
export const UsuarioSchema = z
	.object({
		nombre: z
			.string()
			.min(BR.usuario.nombre.min, "El nombre es obligatorio")
			.max(BR.usuario.nombre.max, `Máximo ${BR.usuario.nombre.max} caracteres`)
			.transform((v) => (BR.usuario.nombre.trim ? v.trim() : v)),

		email: z
			.string()
			.email("Email inválido")
			.max(BR.usuario.email.max, `Máximo ${BR.usuario.email.max} caracteres`)
			.transform((v) => (BR.usuario.email.lowercase ? v.toLowerCase() : v)),

		password: z
			.string()
			.min(BR.usuario.password.min, `Mínimo ${BR.usuario.password.min} caracteres`)
			.max(BR.usuario.password.max, `Máximo ${BR.usuario.password.max} caracteres`)
			.refine((p) => !BR.usuario.password.requireUppercase || /[A-Z]/.test(p), {
				message: "Debe contener al menos una mayúscula",
			})
			.refine((p) => !BR.usuario.password.requireLowercase || /[a-z]/.test(p), {
				message: "Debe contener al menos una minúscula",
			})
			.refine((p) => !BR.usuario.password.requireDigit || /\d/.test(p), {
				message: "Debe contener al menos un número",
			})
			.refine(
				(p) => {
					if (!BR.usuario.password.requireSpecial) return true;
					const esc = escapeForCharClass(BR.usuario.password.specialChars || "");
					return new RegExp(`[${esc}]`).test(p);
				},
				{ message: "Debe contener al menos un carácter especial" }
			),

		rol: z.enum(["admin", "propietario", "inquilino"]).optional(),
		activo: z.boolean().optional(),
		inquilino_id: z.string().nullable().optional(),
		propietario_id: z.string().nullable().optional(),
	})
	.strict();

export const UsuarioCreateSchema = UsuarioSchema.extend({ confirm_password: z.string() }).refine((data) => data.password === data.confirm_password, {
	message: "Las contraseñas no coinciden",
	path: ["confirm_password"],
});

export const UsuarioUpdateSchema = UsuarioSchema.partial();

export type IUsuario = z.infer<typeof UsuarioSchema>;
export type IUsuarioCreate = z.infer<typeof UsuarioCreateSchema>;
export type IUsuarioUpdate = z.infer<typeof UsuarioUpdateSchema>;

// ============================ DEPARTAMENTO ===========================
export const DepartamentoSchema = z
	.object({
		nombre: z.string().min(BR.departamento.nombre.min, "El nombre es obligatorio").max(BR.departamento.nombre.max, `Máximo ${BR.departamento.nombre.max} caracteres`).transform((v) => (BR.departamento.nombre.trim ? v.trim() : v)),
		direccion: z.string().min(BR.departamento.direccion.min, "Dirección muy corta").max(BR.departamento.direccion.max, `Máximo ${BR.departamento.direccion.max} caracteres`).transform((v) => (BR.departamento.direccion.trim ? v.trim() : v)),
		descripcion: z.string().max(BR.departamento.descripcion.max, `Máximo ${BR.departamento.descripcion.max} caracteres`).optional().transform((v) => (v ? v.trim() : v)),
		precio_mensual: z.number().min(BR.departamento.precio_mensual.min).max(BR.departamento.precio_mensual.max),
		propietario_id: z.union([z.string(), z.number()]).optional(),
		estado: z.string().optional(),
	})
	.strict();

export const DepartamentoCreateSchema = DepartamentoSchema;
export const DepartamentoUpdateSchema = DepartamentoSchema.partial();

export type IDepartamento = z.infer<typeof DepartamentoSchema>;

// ================================ PAGO ===============================
export const PagoSchema = z
	.object({
		periodo: z.string().min(1, "Periodo requerido"),
		fecha_pago: z.string().optional().nullable(),
		monto_pagado: z.number().min(0, "Monto no válido"),
		monto_esperado: z.number().min(0, "Monto no válido"),
		metodo: z.string().optional(),
		estado_id: z.number().optional(),
		tipo_pago_id: z.number().min(1, "Tipo de pago requerido"),
		notas: z.string().min(1, "Notas requeridas").max(BR.pago.notas.max),
		contrato_id: z.number().optional(),
	})
	.strict();

export type IPago = z.infer<typeof PagoSchema>;

// ========================= File validation helpers ====================
export const formatFileSize = (bytes: number): string => {
	if (!bytes || bytes <= 0) return "0 B";
	const units = ["B", "KB", "MB", "GB"];
	const i = Math.floor(Math.log(bytes) / Math.log(1024));
	const v = bytes / Math.pow(1024, i);
	return parseFloat((v).toFixed(i === 0 ? 0 : 1)) + " " + units[i];
};

export function validateFileUpload(file: File | undefined | null, allowedMimes: string[], maxSize: number) {
	if (!file) return { valid: true };
	if (!allowedMimes.includes(file.type)) {
		return { valid: false, error: `Tipo de archivo no permitido. Permitidos: ${allowedMimes.join(", ")}` };
	}
	if (file.size > maxSize) {
		return { valid: false, error: `Archivo demasiado grande. Máximo: ${formatFileSize(maxSize)}` };
	}
	return { valid: true };
}

export default {
	UsuarioSchema,
	UsuarioCreateSchema,
	UsuarioUpdateSchema,
	DepartamentoSchema,
	DepartamentoCreateSchema,
	DepartamentoUpdateSchema,
	PagoSchema,
	validateFileUpload,
};
