# BillMate System Design (MERN Stack)

## 1. Executive Summary
BillMate is a multi-tenant SaaS application designed for freelancers and small businesses to manage clients, create and track invoices, and monitor cash flow. Built on the **MERN stack** (**MongoDB**, **Express.js**, **React.js**, **Node.js**) with **Tailwind CSS v4**, it cleanly separates a Vite React SPA from an Express REST/SSE API backed by Mongoose and GridFS.

## 2. Architecture Overview

### 2.1 Technology Stack
- **Database:** MongoDB + Mongoose ODM + GridFS (`receipts` bucket)
- **Backend:** Express 5 (Node.js), JWT (`jsonwebtoken`), `bcryptjs`, `multer`
- **Frontend:** React 19, Vite, React Router v7, JavaScript (`.jsx`/`.js`), Tailwind CSS v4, Shadcn/UI, Framer Motion
- **AI Integration:** Google Gemini API (`@google/generative-ai`)
- **PDF Generation:** jsPDF + jspdf-autotable

### 2.2 Application Structure
- **`src/`**: React SPA (`pages/`, `layouts/`, `components/`, `contexts/`, `lib/`)
- **`server/`**: Express API server (`index.js`, `models/`, `routes/`, `lib/`)

## 3. Data Models (`server/models/`)
- **`User`**, **`Workspace`**, **`WorkspaceMember`** (roles: `owner`, `admin`, `accountant`, `member`)
- **`Client`**, **`Invoice`** (with embedded `invoice_items`)
- **`Expense`**, **`ExpenseCategory`** (receipts stored in MongoDB GridFS)
- **`RecurringInvoice`**, **`AIReport`**, **`ActivityLog`**, **`Notification`**
- **`ClientPortalAccess`**, **`Dispute`**, **`Message`**

## 4. Security & Realtime Flow
- Users authenticate via `/api/auth/login` and `/api/auth/register`; Express verifies passwords with `bcryptjs` and issues a signed JWT stored in an `httpOnly` cookie (`billmate_token`) and/or Bearer header.
- Workspace routes enforce `WorkspaceMember` membership and RBAC (`verifyCanEdit`) on every request.
- Real-time notifications and live invoice updates stream from Express over Server-Sent Events (`/api/workspaces/:slug/events`).
- External clients authenticate to the portal via magic tokens verified server-side and stored in an HMAC-SHA256 signed `httpOnly` cookie (`billmate_portal_session`).
