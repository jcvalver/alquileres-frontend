// Centralized business rules (Phase 0 placeholder)
// This file will hold constants like max lengths, regexes and limits.
// Centralized business rules for frontend
// Define limits, regexes and other business constants here.

export const BUSINESS_RULES = {
	// ======================== USUARIOS ========================
	usuario: {
		nombre: {
			min: 1,
			max: 50,
			trim: true,
			description: "Nombre de usuario",
		},
		email: {
			max: 120,
			// simple email regex for client-side hint (server will enforce stricter rules)
			regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
			lowercase: true,
			description: "Email del usuario",
		},
		password: {
			min: 6,
			max: 30,
			requireUppercase: true,
			requireLowercase: true,
			requireDigit: true,
			requireSpecial: true,
			specialChars: "!@#$%^&*()_+-=[]{}';:\\|,.<>/?",
			description: "Reglas de contraseña",
		},
	},

	// ======================== DEPARTAMENTOS ========================
	departamento: {
		nombre: { min: 1, max: 100, trim: true },
		direccion: { min: 5, max: 100, trim: true },
		descripcion: { min: 0, max: 200, trim: true },
		precio_mensual: { min: 0, max: 999999.99 },
	},

	// ======================== PAGOS ========================
	pago: {
		comprobante: {
			maxSize: 5 * 1024 * 1024, // 5 MB
			allowedMimeTypes: ["image/png", "image/jpeg", "image/gif", "image/webp"],
			allowedExtensions: [".png", ".jpg", ".jpeg", ".gif", ".webp"],
		},
		recibo: {
			maxSize: 5 * 1024 * 1024,
			allowedMimeTypes: ["image/png", "image/jpeg", "image/gif", "image/webp", "application/pdf"],
			allowedExtensions: [".png", ".jpg", ".jpeg", ".gif", ".webp", ".pdf"],
		},
		notas: { max: 200 },
	},

	// ======================== INQUILINOS ========================
	inquilino: {
		nombre: { min: 1, max: 100, trim: true },
		dni: { regex: /^[0-9]{8}$|^[0-9]{11}$/ },
		email: { max: 120, regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
		telefono: { regex: /^[0-9\+\-\(\)\s]+$/, max: 20 },
	},

	// ======================== PROPIETARIOS ========================
	propietario: {
		nombre: { min: 1, max: 100, trim: true },
		dni: { regex: /^[0-9]{8}$|^[0-9]{11}$/ },
		email: { max: 120, regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
		telefono: { regex: /^[0-9\+\-\(\)\s]+$/, max: 20 },
	},
};

export const BR = BUSINESS_RULES;

export default BUSINESS_RULES;
