# Variables de Entorno - Frontend Alquileres

Documentación completa de variables de entorno para desarrollo y producción.

---

## 📋 Variables Disponibles

### **VITE_API_BASE_URL** ✅ Requerida

**Descripción:** URL base del backend API.

**Formato:** URL completa con protocolo

**Ejemplos:**
- Desarrollo: `http://localhost:4000`
- Producción: `https://alquileres-backend-production.up.railway.app`

**Ubicación en Código:**
```typescript
// src/lib/api.ts
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';
```

**Notas:**
- Debe ser accesible desde el navegador del usuario
- NO usar `localhost` en producción
- CORS debe estar configurado en el backend para permitir este origen

---

## 🔧 Cómo Configurar Variables

### **En Desarrollo Local**

1. **Crear `.env.local` (git-ignored)**:
   ```bash
   # .env.local
   VITE_API_BASE_URL=http://localhost:4000
   ```

2. **O usar `.env.development.local`**:
   ```bash
   # .env.development.local (cargado solo con npm run dev)
   VITE_API_BASE_URL=http://localhost:4000
   ```

3. **Verificar que se carga**:
   ```bash
   npm run dev
   # En la consola del navegador:
   # console.log(import.meta.env.VITE_API_BASE_URL)
   ```

### **En Producción (Netlify)**

1. **Ir a Netlify Dashboard**
   - Proyecto → Site settings → Environment variables

2. **Agregar Variable**:
   - Key: `VITE_API_BASE_URL`
   - Value: `https://alquileres-backend-production.up.railway.app`
   - Branch: (Leave empty for all branches)

3. **Redeploy**:
   - Después de agregar variables, hacer rebuild manual
   - Netlify → Deploys → "Trigger deploy"

---

## 🔐 Seguridad

### **Qué está PERMITIDO en Variables**
- ✅ URLs públicas de APIs
- ✅ Feature flags
- ✅ Configuración pública
- ✅ Hosts y puertos

### **Qué está PROHIBIDO**
- ❌ Tokens de autenticación
- ❌ API keys secretas
- ❌ Contraseñas
- ❌ Private keys o certificados

**Razón:** Todo lo que va en `VITE_*` aparece en el bundle JavaScript publicado (es visible en DevTools).

---

## 📄 Archivo `.env.example`

Este archivo debe contener TODAS las variables con valores de ejemplo:

```env
# API Backend
# En desarrollo: http://localhost:4000
# En producción: URL del backend en Railway
VITE_API_BASE_URL=http://localhost:4000
```

**Reglas:**
- Comitear a GitHub (sin valores secretos)
- Usar como referencia para nuevos desarrolladores
- Actualizar cuando se agreguen nuevas variables

---

## 🔄 Cargar Variables Dinámicamente

### **En Runtime (Componentes React)**

```typescript
// Acceder a variable de entorno
const apiBase = import.meta.env.VITE_API_BASE_URL;

// En un componente
export function useApi() {
  const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';
  
  return axios.create({
    baseURL,
    headers: {
      'Authorization': `Bearer ${getToken()}`
    }
  });
}
```

### **En Build Time (Vite)**

```typescript
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    __API_BASE_URL__: JSON.stringify(process.env.VITE_API_BASE_URL),
  },
});
```

---

## ✅ Validación de Variables

### **En Desarrollo**

```bash
# Verificar que Vite carga las variables
npm run dev

# En la consola del navegador (DevTools > Console):
console.log(import.meta.env);
# Esperado: objeto con VITE_API_BASE_URL
```

### **En Build**

```bash
# Verificar variables durante build
npm run build

# Revisar que el archivo compilado tiene la URL correcta
grep -r "api.*railway\|localhost" dist/

# En desarrollo: debería tener localhost
# En producción: debería tener URL de Railway
```

---

## 🚀 Flujo Completo

### **1. Desarrollo Local**

```bash
# Crear archivo local
echo "VITE_API_BASE_URL=http://localhost:4000" > .env.local

# Iniciar backend
cd ../backend
npm run dev

# En otra terminal, iniciar frontend
cd ../frontend
npm run dev
```

### **2. Build para Testing**

```bash
# Build con variables de producción (simulación)
VITE_API_BASE_URL=https://alquileres-backend-production.up.railway.app npm run build

# Preview
npm run preview
# Debería conectarse a backend de producción
```

### **3. Deployment a Netlify**

```bash
# 1. Configurar en Netlify Dashboard
# VITE_API_BASE_URL = https://alquileres-backend-production.up.railway.app

# 2. Push a GitHub
git push origin main

# 3. Netlify automáticamente:
# - Lee variables de Site settings
# - Ejecuta: npm run build (con variables inyectadas)
# - Publica dist/ con URLs correctas
```

---

## 🐛 Troubleshooting

### "API calls van a localhost en producción"

**Causa:** Variable no se inyectó correctamente.

**Verificar:**
```bash
# En Netlify, ver build logs
# Esperar por: "npm run build"

# Si la variable no aparece en logs:
# 1. Verificar nombre: debe ser VITE_API_BASE_URL
# 2. Verificar que no tiene espacios extra
# 3. Reintentar: "Trigger deploy" en Netlify
```

### "CORS error en producción, pero funciona local"

**Causa:** Backend no permite el origen Netlify.

**Solución:**
1. En Railway → Service (backend) → Environment variables
2. Actualizar `CORS_ORIGIN` o `CORS_ORIGINS`:
   ```
   CORS_ORIGIN=https://tu-proyecto.netlify.app
   ```
3. Redeploy backend
4. Esperar ~1 minuto
5. Limpiar cache del navegador y reintentar

### "Variable es undefined en componentes"

**Verificar:**
```typescript
// INCORRECTO (no funciona)
const url = process.env.VITE_API_BASE_URL;

// CORRECTO (funciona)
const url = import.meta.env.VITE_API_BASE_URL;
```

---

## 📚 Referencias

- [Vite - Environment Variables](https://vitejs.dev/guide/env-and-mode.html)
- [Vite - Env Variables and Modes](https://vitejs.dev/guide/ssr.html#environment-variables)
- [Netlify - Environment Variables](https://docs.netlify.com/configure-builds/environment-variables/)
- [Netlify - Branches and Deploys](https://docs.netlify.com/site-deploys/overview/#branch-deploy-controls)

---

**Versión:** 1.0.0  
**Última actualización:** Diciembre 2026
