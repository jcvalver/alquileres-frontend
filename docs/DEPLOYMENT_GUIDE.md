# Guía de Despliegue a Producción - Frontend Alquileres

Frontend React + TypeScript + Vite para desplegar en **Netlify** o plataformas similares.

---

## 📋 Requisitos Previos

- Repositorio en GitHub (Netlify despliega directamente desde GitHub).
- Node.js 18+ instalado localmente.
- Backend en producción desplegado y accesible (ej: Railway).
- Cuenta en Netlify (plan gratuito es suficiente para MVP).

---

## 🚀 Despliegue en Netlify (Paso a Paso)

### **1) Preparación Local**

Verifica que el frontend compila correctamente:

```bash
npm install
npm run build
```

Esperado: Carpeta `dist/` generada sin errores.

Valida que el build sea optimizado:

```bash
npm run preview
```

Accede a `http://localhost:5173` y prueba la interfaz.

### **2) Preparar Variables de Entorno**

Crea un archivo `.env.production.local` localmente (opcional, para testing pre-deploy):

```env
VITE_API_BASE_URL=https://alquileres-backend-production.up.railway.app
```

**Nota:** Este archivo **NO** debe commitearse (está en `.gitignore`).

### **3) Crear Proyecto en Netlify**

1. Accede a [netlify.com](https://netlify.com)
2. Haz login con GitHub
3. Haz clic en **"Add new site"** → **"Import an existing project"**
4. Selecciona tu repositorio del frontend
5. Confirma que Netlify detecta automáticamente:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`

### **4) Configurar Variables de Entorno en Netlify**

1. En tu proyecto Netlify → **Site settings** → **Environment variables**
2. Agrega la variable:

   ```
   VITE_API_BASE_URL = https://alquileres-backend-production.up.railway.app
   ```

   **Notas:**
   - Reemplaza la URL con la URL real de tu backend en Railway.
   - Netlify automáticamente inyecta estas variables durante el build.

### **5) Verificar Configuración de Deploy**

1. **Build & Deploy Settings**:
   - Base directory: (dejar vacío)
   - Build command: `npm run build`
   - Publish directory: `dist`

2. **Redirects (SPA Routing)**:
   - Netlify automáticamente usa `public/_redirects` para redirigir todas las rutas a `index.html`.
   - Verificar que el archivo existe en `public/_redirects`:
     ```
     /*    /index.html   200
     ```

### **6) Desplegar**

1. Haz push de tu código a GitHub:
   ```bash
   git add .
   git commit -m "chore: prepare for production deployment"
   git push origin main
   ```

2. Netlify automáticamente:
   - Detecta el push
   - Ejecuta `npm run build`
   - Publica el contenido de `dist/`
   - Asigna una URL (ej: `https://tu-proyecto.netlify.app`)

3. Monitorea el deploy en Netlify → **Deploys**

### **7) Verificación Post-Deploy**

1. **Acceso a la URL**:
   - Abre `https://tu-proyecto.netlify.app`
   - Verifica que carga sin errores

2. **Login**:
   - Intenta login con credenciales de test
   - Verifica que se conecta al backend correctamente

3. **Funcionalidad Crítica**:
   - Navega a `/dashboard` → Verifica gráficos y datos
   - Navega a `/pagos` → Intenta crear/ver un pago
   - Verifica que las llamadas API van al backend en producción

4. **Consola del Navegador**:
   - Abre DevTools (F12) → **Console**
   - Verifica que no hay errores CORS
   - Verifica que las llamadas van a `https://alquileres-backend-production.up.railway.app`

5. **Performance**:
   - Abre DevTools → **Network**
   - Verifica que `dist/index.html` carga rápido
   - Verifica que los assets (JS, CSS) se cargan correctamente

### **8) Configurar Dominio Personalizado (Opcional)**

1. Netlify → **Site settings** → **Domain management**
2. Haz clic en **"Add custom domain"**
3. Ingresa tu dominio (ej: `alquileres.valvia.com`)
4. Sigue las instrucciones para actualizar DNS en tu registrador

---

## 🔄 Redeploy / Actualizaciones

Cada push a la rama `main` (o la rama configurada) dispara automáticamente un nuevo deploy.

Para desplegar cambios:

```bash
git commit -am "feat: nuevo feature"
git push origin main
```

Netlify automáticamente:
- Recibe el webhook de GitHub
- Ejecuta el build
- Publica los cambios

---

## 🛡️ Checklist de Seguridad Mínimo (MVP)

- [ ] `VITE_API_BASE_URL` apunta al backend en producción (no a localhost)
- [ ] No hay secretos/tokens hardcodeados en el código
- [ ] Variables de entorno sensibles se definen en Netlify, no en el repo
- [ ] `.env.production.local` está en `.gitignore`
- [ ] CORS está configurado en el backend para permitir tu dominio Netlify
- [ ] No hay console.logs con datos sensibles en producción

---

## 🔐 Variables de Entorno Completas

| Variable | Requerida | Ejemplo | Notas |
|----------|-----------|---------|-------|
| `VITE_API_BASE_URL` | ✅ Sí | `https://alquileres-backend-production.up.railway.app` | URL del backend en producción |

**Nota:** Vite solo inyecta variables que comienzan con `VITE_`. Otras variables de sistema se ignoran.

---

## 🐛 Troubleshooting

### "CORS Error en Producción"

**Problema:** En local funciona, pero en producción da error CORS.

**Causa:** Backend no permite el origen Netlify.

**Solución:**
1. En Railway → Service (backend) → Variables
2. Agrega o actualiza `CORS_ORIGIN`:
   ```
   CORS_ORIGIN=https://tu-proyecto.netlify.app
   ```
3. Re-deploy el backend
4. Espera ~1 minuto y recarga el frontend

### "API_BASE_URL no se inyecta"

**Problema:** `VITE_API_BASE_URL` no funciona en el frontend.

**Causa:** Variable no empieza con `VITE_`.

**Solución:**
- Verificar que en Netlify está exactamente: `VITE_API_BASE_URL` (no `API_BASE_URL`)
- Verificar que el código accede como `import.meta.env.VITE_API_BASE_URL`

### "Build falla en Netlify pero funciona local"

**Causa:** Diferencia en versiones de Node.js.

**Solución:**
1. Netlify → **Site settings** → **Build & deploy** → **Environment**
2. Especifica Node.js version:
   ```
   NODE_VERSION=18.17.0
   ```
3. Trigger manual rebuild en Netlify

### "Rutas SPA no funcionan después de refresh"

**Causa:** `public/_redirects` no está configurado.

**Solución:**
1. Verifica que existe `public/_redirects` con:
   ```
   /*    /index.html   200
   ```
2. Asegúrate de que sea ASCII, sin BOM
3. Redeploy

---

## 📚 Referencias Externas

- [Netlify Docs - Deploy React App](https://docs.netlify.com/frameworks/react/)
- [Vite Docs - Build](https://vitejs.dev/guide/build.html)
- [Netlify - Environment Variables](https://docs.netlify.com/configure-builds/environment-variables/)
- [SPA Routing on Netlify](https://docs.netlify.com/routing/overview/#history-pushstate-and-single-page-apps)

---

## ✅ Checklist Rápido (Pre-Deploy)

```
Desarrollo Local:
- [ ] npm install completado sin errores
- [ ] npm run build genera dist/ sin errores
- [ ] npm run preview funciona sin errores
- [ ] Prueba manual: login, navegación, llamadas API

GitHub:
- [ ] Código commiteado y pusheado a main
- [ ] No hay cambios pendientes (git status limpio)

Netlify:
- [ ] Proyecto creado y conectado a GitHub
- [ ] Build command: npm run build
- [ ] Publish directory: dist
- [ ] VITE_API_BASE_URL configurada con URL del backend
- [ ] Deploy completado exitosamente

Post-Deploy:
- [ ] Acceso a URL sin errores 404
- [ ] Login funciona
- [ ] Dashboard muestra datos
- [ ] Llamadas API van al backend correcto
- [ ] No hay errores CORS en DevTools
```

---

**Versión:** 1.0.0  
**Última actualización:** Diciembre 2026  
**Responsable:** Equipo de DevOps
