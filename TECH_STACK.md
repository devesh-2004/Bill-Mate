# BillMate — Complete Tech Stack, NPM Packages & Tools Reference

BillMate is a **MERN Stack** (**M**ongoDB, **E**xpress.js, **R**eact.js, **N**ode.js) multi-tenant invoicing and financial operations SaaS application written in plain JavaScript (`.js` / `.jsx`, ESM `"type": "module"`).

---

## 1. Core Architecture & Technologies

| Technology | Role in BillMate | Where Used |
|---|---|---|
| **MongoDB** | Primary NoSQL database storing users, workspaces, memberships, clients, invoices (with embedded line items), expenses, recurring schedules, disputes, messages, notifications, AI reports, and activity logs; **GridFS** (`receipts` bucket) stores uploaded expense receipt files. | `server/lib/db.js`, `server/lib/gridfs.js`, `server/models/*.js` |
| **Express.js (v5)** | Backend REST API server, middleware pipeline (auth, RBAC, file uploads, cookies, CORS), Server-Sent Events (SSE) realtime stream, and static SPA serving in production (`dist/`). | `server/index.js`, `server/routes/*.js` |
| **React 19** | Single-Page Application (SPA) UI with hooks, context (`AuthContext`, `ThemeProvider`), and nested layouts. | `src/main.jsx`, `src/App.jsx`, `src/pages/**`, `src/components/**` |
| **Node.js (v26, ESM)** | Server runtime for Express API, `node --watch` dev reloader, `node:crypto` token hashing/HMAC signing, and `node:events` pub/sub bus. | `server/**`, `package.json` |
| **Vite** | Frontend dev server (with `/api` proxy to Express `:4000`) and production bundler (`dist/`). Installed alongside `@vitejs/plugin-react` and `@tailwindcss/vite`. | `vite.config.js`, `index.html` |
| **Tailwind CSS v4** | Utility-first styling, light/dark theme tokens via CSS variables, and custom design system tokens. | `src/index.css`, `vite.config.js` |
| **Google Gemini AI** | Generative AI for invoice summaries, payment reminder email drafts, dashboard financial insights, and cash-flow forecasting/risk scoring. | `server/lib/ai.js`, `server/routes/ai.js` |
| **Server-Sent Events (SSE)** | Real-time push stream from Express to React for live notification bell updates, toast alerts, and invoice list refreshes without polling or Redis. | `server/lib/events.js`, `server/routes/workspaces.js`, `src/components/RealtimeProvider.jsx` |

---

## 2. Production NPM Packages (`dependencies`)

### Frontend Core & Routing
| Package | Version | Use Case in BillMate | Where Used |
|---|---|---|---|
| `react` | `19.2.3` | Core UI component library, state/context management (`useState`, `useEffect`, `useCallback`, `useContext`). | All `src/**/*.jsx` |
| `react-dom` | `19.2.3` | Mounts the React root tree into `<div id="root">` inside `index.html`. | `src/main.jsx` |
| `react-router-dom` | `^7.6.0` | Client-side SPA routing (`BrowserRouter`, `Routes`, `Route`, `Outlet`, `Navigate`, `Link`, `useParams`, `useNavigate`, `useSearchParams`, `useLocation`) for public pages, workspace-scoped dashboard routes, and client portal routes. | `src/App.jsx`, layouts, pages, navigation components |
| `axios` | `^1.23.0` | Frontend HTTP client (`apiClient`, `portalClient`) with `withCredentials: true`, JWT bearer interceptor, and automatic Express API URL resolution for CORS and production builds. | `src/lib/api.js` |

### Forms & Schema Validation
| Package | Version | Use Case in BillMate | Where Used |
|---|---|---|---|
| `react-hook-form` | `^7.71.1` | Dynamic invoice line-item form management (`useForm`, `useFieldArray`, `watch`, `register`) with instant subtotal/tax/total recalculation. | `src/components/InvoiceForm.jsx` |
| `@hookform/resolvers` | `^5.2.2` | Bridges `zod` validation schemas into `react-hook-form` (`zodResolver`). | `src/components/InvoiceForm.jsx` |
| `zod` | `^4.3.6` | Both client-side form validation and server-side request payload validation across auth, clients, invoices, expenses, recurring schedules, and team invites. | `src/components/InvoiceForm.jsx`, `src/pages/auth/*.jsx`, `server/routes/*.js` |

### UI Components, Icons, Charts, Motion, PDF & Toasts
| Package | Version | Use Case in BillMate | Where Used |
|---|---|---|---|
| `@radix-ui/react-alert-dialog` | `^1.1.15` | Accessible confirmation modal before marking an invoice as Paid. | `src/components/ui/alert-dialog.jsx`, `src/components/InvoiceView.jsx` |
| `@radix-ui/react-avatar` | `^1.1.11` | Workspace avatar/initials fallback in the workspace switcher dropdown. | `src/components/ui/avatar.jsx`, `src/components/WorkspaceSwitcher.jsx` |
| `@radix-ui/react-dialog` | `^1.1.15` | Accessible modal dialogs for Expense recording, AI payment reminders, Team member invites, and Client invoice disputes. | `src/components/ui/dialog.jsx`, `ExpenseManager.jsx`, `ReminderDialog.jsx`, `InviteMemberDialog.jsx`, `DisputeDialog.jsx` |
| `@radix-ui/react-dropdown-menu` | `^2.1.16` | Dropdown menus for workspace switching, theme selection, notifications inbox, and team member role actions. | `src/components/ui/dropdown-menu.jsx`, `WorkspaceSwitcher.jsx`, `ModeToggle.jsx`, `NotificationBell.jsx`, `MemberActions.jsx` |
| `@radix-ui/react-label` | `^2.1.8` | Accessible form labels linked to inputs across all forms. | `src/components/ui/label.jsx` |
| `@radix-ui/react-scroll-area` | `^1.2.10` | Custom scrollable containers for notification dropdown and invoice activity timeline. | `src/components/ui/scroll-area.jsx`, `NotificationBell.jsx`, `ActivityTimeline.jsx` |
| `@radix-ui/react-select` | `^2.2.6` | Accessible select dropdowns for invoice client/status/currency and team invite roles. | `src/components/ui/select.jsx`, `InvoiceForm.jsx`, `InviteMemberDialog.jsx` |
| `@radix-ui/react-separator` | `^1.1.8` | Clean horizontal dividers inside invoice detail cards and summaries. | `src/components/ui/separator.jsx`, `InvoiceView.jsx`, `ClientDetailPage.jsx`, `PortalInvoicePage.jsx` |
| `@radix-ui/react-slot` | `^1.2.4` | Enables polymorphic `asChild` prop on `Button` and `Badge` so React Router `<Link>` renders cleanly with button/badge styling. | `src/components/ui/button.jsx`, `src/components/ui/badge.jsx` |
| `lucide-react` | `^0.563.0` | Consistent vector icon set across sidebars, dashboard stat cards, tables, modals, and buttons. | All pages & components |
| `framer-motion` | `^12.29.2` | Route transitions, staggered dashboard stat card animations, and landing page entrance/floating card animations. | `src/components/PageTransition.jsx`, `DashboardStats.jsx`, `AIInsights.jsx`, `LandingPage.jsx`, `FeaturesPage.jsx`, `HowItWorksPage.jsx` |
| `recharts` | `^3.7.0` | Interactive responsive area charts for monthly **Revenue Overview** and **Profit vs Loss** (Paid vs Overdue). | `src/components/RevenueChart.jsx`, `src/components/ProfitLossChart.jsx` |
| `sonner` | `^2.0.7` | Toast notifications for sign-in/welcome flash messages and real-time workspace notifications. | `src/layouts/DashboardLayout.jsx`, `src/components/FlashToasts.jsx`, `src/components/RealtimeProvider.jsx` |
| `jspdf` | `^4.0.0` | Client-side PDF invoice document generation (both in the workspace dashboard and the client portal). | `src/components/InvoiceView.jsx`, `src/pages/portal/PortalInvoicePage.jsx` |
| `jspdf-autotable` | `^5.0.7` | Formats invoice line items into clean styled tables inside generated PDFs. | `src/components/InvoiceView.jsx`, `src/pages/portal/PortalInvoicePage.jsx` |

### Styling Utilities
| Package | Version | Use Case in BillMate | Where Used |
|---|---|---|---|
| `class-variance-authority` | `^0.7.1` | Defines variant-driven component styles (`variant`, `size`) for `Button` and `Badge`. | `src/components/ui/button.jsx`, `src/components/ui/badge.jsx` |
| `clsx` | `^2.1.1` | Conditional CSS class joining inside the `cn()` helper. | `src/lib/utils.js` |
| `tailwind-merge` | `^3.4.0` | Safely resolves conflicting Tailwind utility classes when merging component `className` props. | `src/lib/utils.js` |
| `tailwindcss-animate` | `^1.0.7` | CSS animation utilities (`animate-in`, `fade-in`, `slide-in-from-bottom`, Radix dialog/sheet transitions). | `src/index.css` |

### Backend, Database, Auth, AI & Email
| Package | Version | Use Case in BillMate | Where Used |
|---|---|---|---|
| `express` | `^5.1.0` | Backend HTTP framework handling REST endpoints, middleware, SSE streams, and production static serving (`dist/`). | `server/index.js`, `server/routes/*.js` |
| `mongoose` | `^8.15.0` | MongoDB ODM for schema definitions, validation, unique/compound indexes, document population, and underlying **GridFSBucket** file storage. | `server/lib/db.js`, `server/lib/gridfs.js`, `server/models/*.js`, `server/routes/*.js` |
| `bcryptjs` | `^3.0.2` | Hashes user passwords on registration and verifies password hashes on login. | `server/routes/auth.js` |
| `jsonwebtoken` | `^9.0.2` | Signs and verifies 7-day JWT session tokens for authenticated users (`billmate_token`). | `server/lib/auth.js` |
| `cors` | `^2.8.5` | Enables credentialed cross-origin requests between frontend and API. | `server/index.js` |
| `cookie-parser` | `^1.4.7` | Parses `httpOnly` session cookies (`billmate_token` for users, `billmate_portal_session` for client portal). | `server/index.js`, `server/lib/auth.js`, `server/routes/portal.js` |
| `multer` | `^2.0.0` | Parses `multipart/form-data` uploads in memory (`memoryStorage`, 10 MB limit) for expense receipt uploads before streaming to GridFS. | `server/routes/expenses.js` |
| `dotenv` | `^17.2.3` | Loads `.env.local` and `.env` environment variables into `process.env` on Express startup. | `server/index.js` |
| `@google/generative-ai` | `^0.24.1` | Official Google Gemini SDK with model fallback (`gemini-2.5-flash` -> `gemini-2.0-flash` -> `gemini-flash-latest`) for invoice summaries, payment reminders, insights, and cash-flow forecasts. | `server/lib/ai.js` |
| `nodemailer` | `^8.0.10` | Sends team member invite/welcome emails via SMTP (with automatic console-log simulation fallback if `SMTP_*` env vars aren't configured). | `server/lib/email.js`, `server/routes/team.js` |

---

## 3. Development NPM Packages (`devDependencies`)

| Package | Version | Use Case in BillMate | Where Used |
|---|---|---|---|
| `@vitejs/plugin-react` | `^4.5.0` | Enables React Fast Refresh and JSX transformation in Vite (and pulls in Vite itself). | `vite.config.js` |
| `@tailwindcss/vite` | `^4.1.8` | Native Tailwind CSS v4 Vite integration plugin. | `vite.config.js` |
| `tailwindcss` | `^4` | Core Tailwind CSS v4 framework. | `src/index.css` |
| `concurrently` | `^9.1.2` | Runs the Express API (`node --watch server/index.js`) and Vite dev server (`vite`) together in one terminal with `npm run dev`. | `package.json` |
| `eslint` | `^9` | JavaScript/JSX linter enforcing code quality rules across `src/`, `server/`, and root configs. | `eslint.config.mjs`, `npm run lint` |
| `@eslint/js` | `^9.27.0` | Official recommended ESLint JavaScript ruleset. | `eslint.config.mjs` |
| `eslint-plugin-react` | `^7.37.5` | React-specific JSX linting rules (`jsx-runtime`, prop checks). | `eslint.config.mjs` |
| `eslint-plugin-react-hooks` | `^5.2.0` | Enforces Rules of Hooks and `exhaustive-deps` dependency checks. | `eslint.config.mjs` |
| `eslint-plugin-react-refresh` | `^0.4.20` | Warns when non-component exports could break Vite React Fast Refresh. | `eslint.config.mjs` |
| `globals` | `^16.0.0` | Provides `globals.browser` (for `src/`) and `globals.node` (for `server/`) environments in ESLint flat config. | `eslint.config.mjs` |

---

## 4. Built-in Node.js & Browser APIs Used

- **`node:crypto`**: Generates 32-byte client portal magic tokens, hashes tokens with SHA-256 (`client_portal_access`), and signs/verifies `billmate_portal_session` cookies using HMAC-SHA256 + `timingSafeEqual` (`server/lib/portalSession.js`, `server/routes/clients.js`, `server/routes/portal.js`).
- **`node:events` (`EventEmitter`)**: Powers the in-process workspace event bus that feeds Express SSE streams (`server/lib/events.js`).
- **`node:stream` (`Readable`)**: Converts `multer` file buffers into readable streams for MongoDB GridFS uploads (`server/lib/gridfs.js`).
- **Browser `EventSource`**: Consumes live workspace SSE events (`src/components/RealtimeProvider.jsx`), while HTTP API calls go through Axios (`src/lib/api.js`).
- **Browser `localStorage` & `sessionStorage`**: Persists selected theme (`billmate-theme`), JWT token fallback (`billmate_token`), last selected workspace (`workspace_id`), and post-login flash toasts (`bm_flash`).
- **Google Fonts (`Geist` & `Geist Mono`)**: Loaded in `index.html` and mapped to `--font-sans` / `--font-mono` in `src/index.css`.

---

## 5. Project Scripts & Config Files

- **NPM Scripts ([package.json](package.json))**:
  - `npm run dev` — starts Express API (`:4000`, auto-reloading with `node --watch`) + Vite frontend (`:5173`) concurrently.
  - `npm run dev:api` — runs Express API only.
  - `npm run dev:web` — runs Vite dev server only.
  - `npm run build` — builds production React bundle into `dist/`.
  - `npm run preview` — previews the built `dist/` bundle via Vite.
  - `npm start` — starts Express (`server/index.js`) serving both `/api/*` and the production `dist/` SPA.
  - `npm run lint` — runs ESLint across the repository.
- **Tooling Configs**:
  - [vite.config.js](vite.config.js) — Vite plugins, `@` -> `./src` alias, `/api` dev proxy.
  - [jsconfig.json](jsconfig.json) — `@/*` -> `./src/*` editor path resolution.
  - [components.json](components.json) — Shadcn/UI configuration (`new-york` style, JavaScript mode, `src/index.css`).
  - [eslint.config.mjs](eslint.config.mjs) — ESLint v9 flat config for browser React and Node server files.
  - [.env.local](.env.local) / [.env.example](.env.example) — MongoDB URI, JWT/Portal secrets, Gemini AI key/model, ports, and optional SMTP settings.
