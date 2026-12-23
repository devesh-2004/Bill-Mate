# BillMate — AI-Powered Multi-Tenant Invoicing SaaS (MERN Stack)

BillMate is a multi-tenant SaaS application for freelancers, agencies, and small businesses to manage clients, create and track invoices, and understand their cash flow. It is built on the **MERN stack**: **MongoDB** (Mongoose + GridFS), **Express.js**, **React.js** (Vite), and **Node.js**, with **Google Gemini** for AI-assisted financial insights.

## ✨ Current Features

### Workspaces & Multi-Tenancy
- **Workspace-scoped data** — every client, invoice, expense, and setting belongs to a workspace, routed under `/dashboard/:workspaceSlug`.
- **Workspace switcher** to move between workspaces you belong to.
- **Auto-provisioning** — a default workspace is created automatically when a new user registers.
- **Onboarding flow** (`/onboarding`) for creating additional workspaces.

### Team & Access Control
- **Role-based access control** — `owner`, `admin`, `accountant`, and `member` roles via `WorkspaceMember`.
- **Team management page** (`settings/team`) with invite dialog and member role actions.

### Clients & Invoicing
- Full **CRUD** for clients with risk scoring, portal magic links, and client messaging.
- **Dynamic invoice builder** with embedded line items, quantity, price, subtotal, tax rate, and currency.
- **Invoice statuses** — Draft / Pending / Paid / Overdue / Cancelled, with automatic overdue flagging.
- **PDF generation** — invoice PDFs rendered client-side with `jsPDF` + `jspdf-autotable`.

### Client Portal
- **Token-authenticated client portal** at `/portal/verify` and `/portal/dashboard` (HMAC-signed `httpOnly` cookie session), plus `/portal/:invoiceId` for viewing/downloading invoices, raising disputes, updating billing profiles, and messaging.

### AI Assistant (Google Gemini)
- **Invoice summaries** + suggested client-facing messages.
- **Monthly financial insights** — revenue-trend analysis, cash-flow health, and actionable tips.
- **Auto-generated payment reminders** and **Financial forecasting** persisted to `AIReport`.

### Analytics, Operations & Realtime
- Overview stats, Recharts revenue & profit/loss charts, and `ActivityLog` audit timeline.
- **Recurring Invoices** schedule management, **Expense Tracking** with receipt storage in **MongoDB GridFS** (`receipts` bucket), **Notification Center** (real-time Server-Sent Events), and **Global Search** across clients, invoices, members, notifications, and activity logs.

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Database | MongoDB + Mongoose + GridFS (`receipts`) |
| Backend | Node.js, Express 5, JWT (`jsonwebtoken`), `bcryptjs` |
| Frontend | React 19, Vite, React Router v7, JavaScript (`.jsx`/`.js`) |
| Styling | Tailwind CSS v4, Shadcn/UI, Framer Motion |
| AI | Google Gemini (`@google/generative-ai`) |
| Forms / Validation | React Hook Form + Zod |
| Charts / PDF | Recharts, jsPDF + jspdf-autotable |

## 🚦 Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Environment variables** — configure `.env.local`:
   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/billmate
   JWT_SECRET=your_random_jwt_secret
   PORTAL_SESSION_SECRET=your_portal_cookie_secret
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-2.5-flash
   API_PORT=4000
   # Team invite emails (SMTP — optional)
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_org@gmail.com
   SMTP_PASS=your_gmail_app_password
   SMTP_FROM=your_org@gmail.com
   ```

3. **Ensure MongoDB is running** (local `mongod` or MongoDB Atlas URI in `MONGODB_URI`).

4. **Run dev servers** (Vite frontend on `:5173` + Express API on `:4000`)
   ```bash
   npm run dev
   ```

5. **Production build & serve**
   ```bash
   npm run build
   npm start
   ```
