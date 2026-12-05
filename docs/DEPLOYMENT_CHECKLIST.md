# ✅ CHECKLIST DE DEPLOYMENT A PRODUCCIÓN
## Frontend Alquileres - Validación Completa

Fecha de Deployment: ____________  
Versión: ____________  
Responsable: ____________  
Plataforma Deploy: ☐ Netlify ☐ Vercel ☐ Otra: ____________

---

## ✅ FASE 1: VALIDACIÓN LOCAL (Dev Environment)

### 1.1 Sincronización de Código

- [ ] **Git Status Limpio**
  ```bash
  git status
  # Esperado: "nothing to commit, working tree clean"
  ```
  
- [ ] **Rama Correcta**
  ```bash
  git branch -v
  # Esperado: en rama main o deploy
  ```

- [ ] **Commits Recientes Revisados**
  ```bash
  git log --oneline -5
  # Verificar: cambios esperados están commiteados
  ```

### 1.2 Dependencias y Estructura

- [ ] **node_modules Actualizado**
  ```bash
  npm install
  # Esperado: "added X packages" o "up to date"
  ```

- [ ] **package.json Validado**
  ```bash
  cat package.json | grep -A 5 '"dependencies"'
  # Verificar: versiones correctas, sin duplicados
  ```

- [ ] **package-lock.json Existente**
  ```bash
  ls -lah package-lock.json
  # Esperado: archivo presente y actualizado
  ```

- [ ] **node_modules/.bin/vite Existente**
  ```bash
  ls node_modules/.bin/vite
  # Esperado: archivo ejecutable presente
  ```

### 1.3 Configuración TypeScript

- [ ] **tsconfig.json Válido**
  ```bash
  cat tsconfig.json | head -20
  # Verificar: "module": "esnext", "target": "ES2020"
  ```

- [ ] **TypeScript Compilation**
  ```bash
  npx tsc --noEmit
  # Esperado: Sin errores (0 errors)
  ```

- [ ] **No hay errores de tipos en src/**
  ```bash
  # Revisar archivos .ts y .tsx
  # Esperado: sin líneas rojas en VS Code
  ```

### 1.4 Build Local

- [ ] **Build Exitoso**
  ```bash
  npm run build
  # Esperado: "✓ built in Xs" sin errores
  ```

- [ ] **Carpeta dist/ Generada**
  ```bash
  ls -la dist/
  # Verificar: index.html presente, assets/, .js y .css
  ```

- [ ] **dist/index.html Válido**
  ```bash
  cat dist/index.html | head -20
  # Verificar: <!DOCTYPE html>, <head>, <body>, script tags
  ```

- [ ] **Assets Compilados**
  ```bash
  ls -lah dist/assets/
  # Esperado: múltiples .js, .css con hashes (ej: main.abc123.js)
  ```

- [ ] **Tamaño de Build Razonable**
  ```bash
  du -sh dist/
  # Esperado: < 500 KB (si está > 1 MB, posible problema)
  ```

### 1.5 Preview (Simulación de Producción)

- [ ] **Build Preview Funciona**
  ```bash
  npm run preview
  # Esperado: "Local: http://localhost:5173"
  ```

- [ ] **Acceso sin errores**
  - Abre http://localhost:5173 en navegador
  - Esperado: página carga, no hay errores 404

- [ ] **Routing SPA Funciona**
  - Navega a `/login`
  - Haz refresh (F5)
  - Esperado: sigue en `/login`, no error 404

- [ ] **Consola Limpia**
  - DevTools → Console
  - Esperado: sin errores rojos (warnings ok)

- [ ] **Network Requests**
  - DevTools → Network
  - Interactúa con la app
  - Verificar: requests a backend van a `localhost:4000` (o URL configurada)

---

## ✅ FASE 2: Validación de Variables de Entorno

### 2.1 Configuración Local

- [ ] **.env.example Existente**
  ```bash
  ls -lah .env.example
  # Esperado: archivo presente
  ```

- [ ] **.env.example Documentado**
  ```bash
  cat .env.example
  # Verificar: VITE_API_BASE_URL y otras variables documentadas
  ```

- [ ] **No hay .env o .env.local commiteado**
  ```bash
  git status | grep ".env"
  # Esperado: sin archivos .env en la lista
  ```

- [ ] **.env.* en .gitignore**
  ```bash
  cat .gitignore | grep ".env"
  # Esperado: ".env.local" y ".env*.local" en la lista
  ```

### 2.2 Variables de Entorno para Producción

- [ ] **VITE_API_BASE_URL Definida**
  ```bash
  # Verificar URL del backend en producción
  # Ejemplo: https://alquileres-backend-production.up.railway.app
  echo "URL Backend: ___________________________"
  ```

- [ ] **Backend URL Accesible**
  ```bash
  # Test: curl a un endpoint del backend
  curl -s https://[TU_BACKEND_URL]/api/health | jq .
  # Esperado: { "status": "ok" }
  ```

- [ ] **No hay localhost en prod vars**
  - VITE_API_BASE_URL NO debe contener "localhost"
  - Debe ser URL pública del backend

---

## ✅ FASE 3: Validación de Configuración para Deploy

### 3.1 Vite Configuration

- [ ] **vite.config.ts Válido**
  ```bash
  cat vite.config.ts
  # Verificar: definición correcta, sin errores syntax
  ```

- [ ] **Base Path Configurado (si aplica)**
  ```bash
  grep -n "base:" vite.config.ts
  # Si proyecto no es root: base: "/app-name/" correcto
  ```

### 3.2 Public Files

- [ ] **public/ Existe**
  ```bash
  ls -la public/
  # Verificar: directorio presente
  ```

- [ ] **public/_redirects Existente (Netlify)**
  ```bash
  cat public/_redirects
  # Esperado: "/*    /index.html   200"
  ```

- [ ] **public/_redirects Sin BOM**
  ```bash
  # Verificar con editor que no tenga BOM (UTF-8 sin BOM)
  file public/_redirects
  # Esperado: ASCII text
  ```

### 3.3 Tailwind & Estilos

- [ ] **tailwind.config.js Válido**
  ```bash
  cat tailwind.config.js | head -10
  # Verificar: content paths correctos
  ```

- [ ] **postcss.config.js Existente**
  ```bash
  cat postcss.config.js
  # Esperado: referencia a tailwindcss
  ```

- [ ] **CSS Global Cargado**
  ```bash
  grep -r "index.css\|App.css" src/main.tsx
  # Esperado: imports de CSS presentes
  ```

---

## ✅ FASE 4: Validación de Código

### 4.1 Sin Hardcoding

- [ ] **Sin URLs Hardcodeadas**
  ```bash
  grep -r "localhost:4000\|localhost:3000" src/
  # Esperado: sin resultados (0 matches)
  ```

- [ ] **Sin Tokens/Secrets Hardcodeados**
  ```bash
  grep -r "token:\|secret:\|password:" src/
  # Verificar: que sean variables, no valores reales
  ```

- [ ] **Sin console.log de Datos Sensibles**
  ```bash
  grep -r "console.log.*token\|console.log.*password" src/
  # Esperado: sin resultados sensibles
  ```

### 4.2 API Configuration

- [ ] **api.ts Importa Variable de Entorno**
  ```bash
  grep -n "VITE_API_BASE_URL" src/lib/api.ts
  # Esperado: presente (ej: import.meta.env.VITE_API_BASE_URL)
  ```

- [ ] **Fallback a URL Default (opcional)**
  ```bash
  grep -n "localhost:4000" src/lib/api.ts
  # Verificar: solo como fallback, NO como principal
  ```

### 4.3 Componentes Críticos

- [ ] **Login Funciona Localmente**
  - Navega a `/login`
  - Intenta login con credenciales válidas
  - Esperado: redirección a `/dashboard`

- [ ] **Dashboard Muestra Datos**
  - Después de login, en `/dashboard`
  - Verificar: gráficos, métricas cargan sin errores

- [ ] **Pagos / Contratos Cargan**
  - Navega a `/pagos`, `/contratos`
  - Verificar: tablas cargan datos del backend

- [ ] **Upload de Archivos Funciona**
  - En pagos: intenta agregar recibo/comprobante
  - Esperado: upload sin errores

---

## ✅ FASE 5: Preparación de Netlify

### 5.1 Proyecto en Netlify

- [ ] **Proyecto Creado**
  - Netlify.com → Dashboard
  - Verificar: proyecto listado

- [ ] **Conexión a GitHub OK**
  - Netlify → Site settings → Repository
  - Verificar: GitHub auth correcta

- [ ] **Build Settings Correctos**
  ```
  Build command: npm run build
  Publish directory: dist
  Node version: 18.x (o mayor)
  ```

### 5.2 Variables de Entorno en Netlify

- [ ] **VITE_API_BASE_URL Agregada**
  - Netlify → Site settings → Environment variables
  - Variable: `VITE_API_BASE_URL`
  - Valor: `https://[URL_BACKEND_PRODUCCION]`

- [ ] **Sin Secretos Expuestos**
  - Revisar que solo haya variables públicas
  - Verificar: ninguna contiene tokens o keys privadas

### 5.3 Deploy Settings

- [ ] **Rama Correcta**
  - Base branch: `main` (o la que uses)

- [ ] **Build Notifications (opcional)**
  - Habilitar notificaciones de deploy

- [ ] **Auto-publish Habilitado**
  - Verification: cada push redeploya automáticamente

---

## ✅ FASE 6: Deploy y Validación Post-Deploy

### 6.1 Trigger Deploy Manual

- [ ] **Build Exitoso en Netlify**
  - Netlify → Deploys → "Trigger deploy"
  - Esperado: "Published" estado, sin errores

- [ ] **Build Time Razonable**
  - Esperado: < 2 minutos (si tarda más, revisar logs)

- [ ] **Revisar Build Logs**
  - Netlify → Deploys → Ver logs
  - Esperado: "npm run build" se ejecutó correctamente

### 6.2 Validación de URL

- [ ] **Acceso a URL Principal**
  ```bash
  curl -I https://[TU_PROYECTO].netlify.app
  # Esperado: HTTP 200
  ```

- [ ] **index.html Carga**
  ```bash
  curl https://[TU_PROYECTO].netlify.app | head -20
  # Esperado: HTML válido con <head>, <body>
  ```

### 6.3 Testing en Producción

- [ ] **Login Funciona**
  - Abre https://[TU_PROYECTO].netlify.app/login
  - Intenta login con credenciales válidas
  - Esperado: redirección a dashboard

- [ ] **Dashboard Accesible**
  - Navega a https://[TU_PROYECTO].netlify.app/dashboard
  - Esperado: gráficos y datos cargan

- [ ] **Pagos / Contratos Cargan**
  - Prueba navegación a múltiples páginas
  - Esperado: sin errores 404

- [ ] **API Calls Correctas**
  - DevTools → Network
  - Interactúa con la app
  - Verificar: requests van a backend URL de producción

- [ ] **Console Limpia**
  - DevTools → Console
  - Esperado: sin errores rojos
  - Warnings OK

- [ ] **Sin Errores CORS**
  - DevTools → Console
  - Esperado: sin "Access-Control-Allow-Origin" errors

### 6.4 Performance

- [ ] **Carga Rápida**
  - PageSpeed Insights: https://pagespeed.web.dev/
  - Valor esperado: > 80 (Performance)

- [ ] **Tamaño de Assets Razonable**
  - DevTools → Network
  - main.js: < 200 KB
  - Total: < 500 KB

- [ ] **Caching Headers Correctos**
  - DevTools → Network → Response Headers
  - Verificar: `Cache-Control` para assets con hash

---

## ✅ FASE 7: Seguridad y Finalización

### 7.1 Checklist de Seguridad

- [ ] **CORS Configurado en Backend**
  - Backend → CORS_ORIGIN debe permitir dominio Netlify

- [ ] **HTTPS Forzado**
  - Netlify automáticamente usa HTTPS
  - Verificar: URL es https://, no http://

- [ ] **No hay Secretos en Código**
  ```bash
  grep -r "password:\|token:\|api.key" src/
  # Esperado: sin resultados sensibles
  ```

- [ ] **Environment Variables Segregadas**
  - Dev vars en `.env.local` (git-ignored)
  - Prod vars en Netlify
  - No duplicadas

### 7.2 Documentación

- [ ] **README Actualizado**
  - Menciona URL de producción
  - Pasos de deployment documentados

- [ ] **Este Checklist Firmado**
  ```
  Fecha: _______________
  Responsable: ___________________ (firma)
  Validador: ___________________ (firma)
  ```

---

## 📊 Resumen de Validación

| Fase | Estado | Notas |
|------|--------|-------|
| 1. Código Local | ☐ OK / ☐ Problemas | ____________ |
| 2. Variables Env | ☐ OK / ☐ Problemas | ____________ |
| 3. Config Deploy | ☐ OK / ☐ Problemas | ____________ |
| 4. Código | ☐ OK / ☐ Problemas | ____________ |
| 5. Netlify Setup | ☐ OK / ☐ Problemas | ____________ |
| 6. Deploy & Test | ☐ OK / ☐ Problemas | ____________ |
| 7. Seguridad | ☐ OK / ☐ Problemas | ____________ |

**Estado General:** ☐ LISTO PARA PRODUCCIÓN / ☐ REQUIERE AJUSTES

---

## 🔗 Referencias

- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) - Guía paso a paso
- [../README.md](../README.md) - Documentación principal
- Netlify Docs: https://docs.netlify.com/

---

**Versión:** 1.0.0  
**Última actualización:** Diciembre 2026  
**Responsable:** Equipo de DevOps
