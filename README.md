# Alquileres Frontend (VALVIA)

Frontend web application for managing rental payments, contracts and tenants. Built with React + TypeScript and Vite.

This README contains technical details, how to run the project, a short overview of the pages and a description of main modules.

---

## Technical summary

- Project: `alquileres-frontend`
- Framework: React 19 (TSX) with Vite
- Language: TypeScript
- Styling: Tailwind CSS

Main libraries (from `package.json`)

- react: ^19.1.1
- react-dom: ^19.1.1
- vite: ^7.1.2
- typescript: ~5.8.3
- tailwindcss: ^3.4.14
- react-router-dom: ^7.9.1
- axios: ^1.12.1
- react-datepicker: ^8.7.0
- date-fns: ^4.1.0
- framer-motion: ^12.23.22
- react-hot-toast: ^2.6.0
- recharts: ^3.2.0
- lucide-react (icons): ^0.544.0

Dev & linting

- eslint: ^9.33.0
- @vitejs/plugin-react: ^5.0.0
- postcss / autoprefixer

Notes: see `package.json` for exact versions and full dependency list.

---

## Quick start

Install dependencies:

```powershell
npm install
```

Run dev server:

```powershell
npm run dev
```

Build for production:

```powershell
npm run build
```

Preview production build:

```powershell
npm run preview
```

Lint (if configured):

```powershell
npm run lint
```

---

## Environment

- The frontend expects an API backend.
- Configure it via Vite env var:
  - `VITE_API_BASE_URL`

### API base URL

- Local dev (example): `http://localhost:4000`
- Production backend (Railway): `https://alquileres-backend-production.up.railway.app`

Create a local `.env` file (or copy `.env.example`) and set:

```env
VITE_API_BASE_URL=https://alquileres-backend-production.up.railway.app
```

Notes:

- All API calls should go through the centralized helper in `src/lib/api.ts` (it auto-attaches the auth token).
- If `VITE_API_BASE_URL` is not set, the code falls back to `http://localhost:4000`.

---

## Project structure (high level)

- `src/`
  - `main.tsx` — app bootstrap
  - `App.tsx` — router + top-level routes
  - `pages/` — page-level components (Dashboard, Login, Pagos, Contratos, etc.)
  - `components/` — reusable UI components (Header, Footer, Layout, Sidebar, widgets, etc.)
  - `components/ui/` — small UI primitives (Input, Button, Select, Card, etc.)
  - `services/` — thin API clients for each domain (pagos, contratos, inquilinos...)
  - `lib/` — small helpers and utilities

---

## Pages (functional description)

Below is a short description of what each page does and the main functionality you will find there.

- **Login** (`src/pages/Login.tsx`)
  - Public authentication page. Collects email/password and calls backend `/api/auth/login`.
  - On success stores token in localStorage and navigates to `/dashboard`.
  - The login page uses a specific footer variant (visual treatment and fixed positioning on large screens).

- **Dashboard** (`src/pages/Dashboard.tsx`)
  - Landing page after login. Shows key metrics and charts (uses `recharts`) such as payments summary, overdue counts, and charts for reporting.

- **Pagos** (`src/pages/Pagos.tsx`)
  - View and manage payments. Uses `PagosPorContrato` to list payments grouped by contract.
  - Add/edit/view payments using modal flows, upload comprobantes/recibos, download attachments, filter by type and state, and inline validation.

- **Contratos** (`src/pages/Contratos.tsx`)
  - Contract list and details. Links to payment history per contract.

- **Inquilinos** (`src/pages/Inquilinos.tsx`)
  - Tenant management: list, create, edit tenants and contact data.

- **Departamentos** (`src/pages/Departamentos.tsx`)
  - Property management: list and basic CRUD for departments.

- **Usuarios** (`src/pages/Usuarios.tsx`)
  - User administration: manage application users and roles.

- **Reportes** (`src/pages/Reportes.tsx`)
  - Charts and exports for reporting (recharts + server aggregates).

---

## Notable components & modules

- `src/components/Layout.tsx` — App layout used by protected routes (Sidebar, Navbar and Footer).
- `src/components/PagosPorContrato.tsx` — Main payments UI: grouped payments, modals for add/edit/view, date pickers, file upload previews and downloads.
- `src/components/ui/` — UI primitives: `Input`, `Button`, `Select`, `Card`, `Badge`, `Accordion`.
- `src/components/Footer.tsx` — Footer with `variant` prop and optional `fixed` behavior for the login page.
- `src/components/Sidebar.tsx` / `Navbar.tsx` — Navigation.

---

## Services (API wrappers)

Under `src/services/` you will find modules that call backend REST endpoints and return JSON. Examples include:

- `pagosService.ts` — list/create/update/delete payments, attach files
- `contratosService.ts` — contract related endpoints
- `inquilinosService.ts` — tenant endpoints
- `usuariosService.ts` — user endpoints
- `reportesService.ts` — endpoints that return aggregates / data for charts

These services centralize API calls and are the place to wire authentication headers or centralized error handling.

---

## File uploads and previews

- The UI supports uploading `comprobante` and `recibo` files when adding/updating pagos.
- Client-side validations exist: images-only uploads and maximum file size (5 MB) are enforced where appropriate.
- Previews use `URL.createObjectURL` for instant preview; downloads use fetch -> blob to preserve server filenames and force-download behavior.

---

## Date handling

- The app uses `react-datepicker` together with `date-fns` (locale `es`) for month/year and date picking.
- Utilities in `src/lib/utils.ts` help normalize ISO date strings and avoid timezone shifts when parsing YYYY-MM-DD.

---

## Accessibility & UX

- Components use semantic HTML and accessible labels; modals implement keyboard handlers and focus management.
- Notifications use `react-hot-toast` for ephemeral messages.

---

## Development notes

- Tailwind is configured in `tailwind.config.js` and global CSS in `src/index.css`.
- If date pickers are rendered inside modals you may see popper stacking issues; helper classes are available to control z-index, or consider using `withPortal` on the datepicker.

---

## Deployment / Build

- Build: `npm run build` (runs `tsc -b` then `vite build`). The generated `dist/` folder can be deployed to any static host or served behind a reverse proxy.

### Netlify

- Build command: `npm run build`
- Publish directory: `dist`
- Environment variables:
  - `VITE_API_BASE_URL=https://alquileres-backend-production.up.railway.app`

SPA routing:

- This project includes `public/_redirects` so refreshing deep links (e.g. `/dashboard`, `/pagos`) works on Netlify.

---

## Next steps I can help with

- Generate a per-component API reference (props and events) for core components like `PagosPorContrato`.
- Add example screenshots or a setup GIF for onboarding new developers.
- Create minimal stub pages for `/privacy` and `/terms` and wire the footer links.

Tell me which of those you'd like and I will implement it.
