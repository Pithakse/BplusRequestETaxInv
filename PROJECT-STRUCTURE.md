# Project Structure - Tax Invoice System

## 📁 Overview

โครงสร้างโปรเจกต์แยก Frontend และ Backend ชัดเจน:

```
BplusRequestETaxInv/
├── frontend/          # React + TypeScript Frontend (root level)
│   ├── src/          # Source code
│   ├── public/       # Static assets
│   └── package.json  # Frontend dependencies
│
├── backend/          # Node.js + Express + MSSQL Backend
│   ├── src/          # Source code
│   ├── .env.example  # Environment template
│   └── package.json  # Backend dependencies
│
└── docs/             # Documentation
    ├── api-spec.yaml # OpenAPI specification
    └── ...          # Other documentation files
```

---

## 🎨 Frontend Structure (`src/`)

### Components (`src/components/`)

**Base UI Components** (`components/ui/`)
- shadcn-ui components (button, input, dialog, table, etc.)
- Reusable UI primitives

**Feature Components** (`components/`)
- `InvoiceDashboard.tsx` - Dashboard metrics and charts
- `InvoicePDF.tsx` - PDF generation component
- `LanguageSwitcher.tsx` - Multi-language switcher
- `ProtectedRoute.tsx` - Route protection wrapper
- `QrDebugPanel.tsx` - QR code debugging tool
- `QrLoadingScreen.tsx` - QR processing loading screen

**Step Components** (`components/steps/`)
- `Step1ShortInvoice.tsx` - Short invoice input
- `Step2BuyerProfile.tsx` - Buyer profile form
- `Step3Review.tsx` - Review and submit
- `StepTouristInfo.tsx` - Tourist information form
- `StepTouristItems.tsx` - Tourist items form
- `StepTouristReview.tsx` - Tourist review
- `SuccessPage.tsx` - Success confirmation

### Pages (`src/pages/`)

- `Index.tsx` - Main invoice request page
- `TouristVatRefund.tsx` - e-VRT request page
- `Admin.tsx` - Admin console
- `Auth.tsx` - Authentication page
- `InvoicePreview.tsx` - Invoice PDF preview
- `NotFound.tsx` - 404 page

### Services (`src/services/`)

**Domain Services:**
- `admin.service.ts` - Admin operations
- `auth.service.ts` - Authentication
- `buyer.service.ts` - Buyer profile management
- `company-registry.service.ts` - External registry lookups (DBD, RD)
- `invoice.service.ts` - Invoice request operations
- `pos-store.service.ts` - POS store operations
- `tourist-vat-refund.service.ts` - Tourist VAT refund operations

**Service Pattern:**
- Each service encapsulates API calls for one domain
- Uses `dataAdapter` from `api-config.ts` for backend abstraction
- Returns typed data (TypeScript interfaces)

### Adapters (`src/adapters/`)

**Backend Abstraction Layer:**
- `api-adapter.ts` - Express + MSSQL backend implementation
- `supabase-adapter.ts` - Supabase backend implementation (legacy/optional)
- `types.ts` - Adapter interface definitions (`IDataAdapter`, `IAuthAdapter`)

**Adapter Pattern:**
- Frontend services use adapters via `dataAdapter` from `api-config.ts`
- Allows switching between Supabase and Express+MSSQL without code changes
- All adapters implement `IDataAdapter` interface

### Contexts (`src/contexts/`)

- `AuthContext.tsx` - Authentication state management
- `LanguageContext.tsx` - Multi-language support (TH, EN, ZH, LO, MY)

### Utilities (`src/lib/`)

- `api-config.ts` - Backend mode selection (Supabase vs API)
- `export-utils.ts` - CSV export utilities
- `invoice-helpers.ts` - Invoice calculation/formatter helpers
- `qr-utils.ts` - QR code parsing utilities

### Types (`src/types/`)

- `invoice.ts` - TypeScript type definitions for invoices, buyers, stores, etc.

---

## ⚙️ Backend Structure (`backend/`)

### Main Entry (`backend/src/app.js`)

- Express app setup
- Middleware configuration (CORS, Helmet, JSON parser)
- Route mounting
- Error handling
- Server startup

### Configuration (`backend/src/config/`)

- `database.js` - MSSQL connection pool management
  - `getPool()` - Get connection pool
  - `query(sql, params)` - Execute SQL query helper
  - `closePool()` - Graceful shutdown

### Middleware (`backend/src/middleware/`)

- `auth.js` - JWT authentication middleware
  - `authenticateToken` - Verify JWT token
  - `requireAdmin` - Require admin role
  - `requireAdminOrStoreOwner` - Require admin or store owner role
- `validation.js` - Request validation using express-validator
  - Validators for common fields (UUID, email, tax ID, etc.)

### Routes (`backend/src/routes/`)

**Authentication:**
- `auth.routes.js` - Register, login, logout, refresh token, email verification

**Admin:**
- `admin.routes.js` - Admin setup, pending users, approve/reject users

**Users:**
- `users.routes.js` - User management, role management

**Buyers:**
- `buyers.routes.js` - Buyer profile search, create, get

**POS Stores:**
- `pos-stores.routes.js` - Store CRUD, validation

**Invoice Requests:**
- `invoice-requests.routes.js` - Invoice request CRUD, full payload export

**Invoice Items:**
- `invoice-items.routes.js` - Item CRUD

**Invoice Summaries:**
- `invoice-summaries.routes.js` - Summary CRUD

**Tourist VAT Refunds:**
- `tourist-vat-refunds.routes.js` - e-VRT CRUD, full payload export

**Registry:**
- `registry.routes.js` - DBD lookup, RD VAT lookup

**Short Invoices:**
- `short-invoices.routes.js` - Short invoice validation

### Utilities (`backend/src/utils/`)

- `problem.js` - RFC7807 Problem Details error format helper
  - `sendProblem(res, options)` - Send standardized error response

### Migrations (`backend/src/migrations/`)

- `001_initial_schema.sql` - Initial database schema
- `002_add_admin_approval.sql` - Admin approval workflow
- `003_add_invoice_mode_to_pos_stores.sql` - Invoice mode (tax_only, tourist_only, both)
- `004_add_tourist_vat_refunds.sql` - Tourist VAT refund tables
- `run.js` - Migration runner script

---

## 📚 Documentation (`docs/`)

- `api-spec.yaml` - OpenAPI 3.0 specification
- `PROGRAM-SPEC.md` - Complete system specification
- `CODE-ORGANIZATION-SUMMARY.md` - Code organization summary
- `mssql-schema.sql` - Complete database DDL
- `NAMING-STANDARD.md` - Naming conventions
- `PROJECT-STANDARD-AGREEMENT.md` - Project standards
- `QA-PROTOCOL.md` - Quality assurance protocol
- `AUTH-GUIDE.md` - Authentication guide
- `DEPLOYMENT.md` - Deployment instructions

---

## 🔄 Data Flow

### Frontend → Backend

1. **User Action** → React Component
2. **Component** → Service (e.g., `invoice.service.ts`)
3. **Service** → Adapter (`dataAdapter` from `api-config.ts`)
4. **Adapter** → HTTP Request (Express API or Supabase)
5. **Backend Route** → Database Query (MSSQL)
6. **Response** → Adapter → Service → Component → UI Update

### Naming Convention Mapping

- **Frontend/API**: `camelCase` (e.g., `shortInvoiceNo`, `invoiceDate`)
- **Database**: `snake_case` (e.g., `short_invoice_no`, `invoice_date`)
- **Mapping**: Route handlers convert between formats using helper functions

---

## 🚀 Development Workflow

### 1. Frontend Development

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

### 2. Backend Development

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with MSSQL connection details

# Run migrations
npm run migrate

# Start dev server
npm run dev

# Start production server
npm start
```

### 3. Full Stack Development

```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend
npm run dev
```

---

## 📦 Build & Deployment

### Frontend Build

```bash
npm run build
# Output: dist/
```

### Backend Deployment

- Copy `backend/` directory to server
- Install dependencies: `npm install --production`
- Configure `.env`
- Run migrations: `npm run migrate`
- Start server: `npm start` (or use PM2/systemd)

---

## 🔐 Environment Variables

### Frontend (`.env`)

```env
VITE_USE_API=true                    # Use Express API (true) or Supabase (false)
VITE_API_BASE_URL=http://localhost:3001/api
VITE_SUPABASE_URL=...                # Only if using Supabase
VITE_SUPABASE_PUBLISHABLE_KEY=...    # Only if using Supabase
VITE_LIFF_ID=...                     # LINE LIFF ID
```

### Backend (`backend/.env`)

```env
PORT=3001
NODE_ENV=production
DB_HOST=localhost
DB_PORT=1433
DB_USER=sa
DB_PASSWORD=...
DB_NAME=tax_invoice_db
JWT_SECRET=...
JWT_EXPIRES_IN=7d
ADMIN_SETUP_KEY=...
CORS_ORIGIN=*
```

---

## 📜 Scripts (`scripts/`)

### Build (Binary Packaging)

- **build-frontend-binary.ps1** — Build Frontend และคัดลอกไป `delivery/frontend-binary`
- **build-backend-binary.ps1** — Build Backend และคัดลอกไป `delivery/backend-binary`
- **build-all-binaries.ps1** — รันทั้ง Frontend และ Backend
- **create-zip-files.ps1** — สร้าง ZIP จากโฟลเดอร์ใน delivery
- **create-delivery-package.ps1** — สร้าง delivery package สมบูรณ์ (build + ZIP + docs)

### Deploy (IIS + MSSQL)

- **deploy-backend.ps1** — คัดลอก Backend ไปตำแหน่งติดตั้ง, npm install, รัน migration (เลือก start)
- **deploy-frontend-iis.ps1** — คัดลอกโฟลเดอร์ dist ไป path ที่ IIS ใช้
- **deploy-iis-mssql.ps1** — รัน deploy ทั้ง Backend และ Frontend ตามพารามิเตอร์

ดูรายละเอียดใน `docs/INSTALLATION-GUIDE-IIS-MSSQL.md` และ `docs/DEPLOYMENT.md`

---

## ✅ Code Standards

- **Naming**: camelCase (API/Frontend), snake_case (Database)
- **Components**: Functional components with TypeScript
- **Services**: Class-based services with async methods
- **Routes**: Express router with middleware
- **Error Handling**: RFC7807 Problem Details format
- **Type Safety**: Full TypeScript coverage in frontend

---

**Last Updated:** 2026-01-28  
**Version:** 1.1
