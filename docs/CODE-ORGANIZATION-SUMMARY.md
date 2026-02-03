# Code Organization Summary - Tax Invoice System

## 1. Overview

This document summarizes the code organization, structure, and cleanup performed to ensure:
- Standard naming conventions (camelCase for API/Frontend, snake_case for Database)
- Proper separation of components, services, and routes
- Removal of unnecessary code and mock data
- Complete backend web service endpoints with Express + MSSQL
- No syntax errors

---

## 2. Code Structure

### 2.1 Frontend Structure (`src/`)

```
src/
├── components/          # Reusable UI components
│   ├── ui/             # shadcn-ui base components
│   ├── steps/          # Multi-step form components
│   ├── InvoiceDashboard.tsx
│   ├── InvoicePDF.tsx
│   ├── LanguageSwitcher.tsx
│   └── ProtectedRoute.tsx
├── contexts/            # React contexts (Auth, Language)
├── services/           # API service layer
│   ├── admin.service.ts
│   ├── auth.service.ts
│   ├── buyer.service.ts
│   ├── company-registry.service.ts
│   ├── invoice.service.ts
│   ├── pos-store.service.ts
│   └── tourist-vat-refund.service.ts
├── adapters/           # Backend abstraction layer
│   ├── api-adapter.ts
│   ├── supabase-adapter.ts
│   └── types.ts
├── pages/              # Page components
│   ├── Index.tsx
│   ├── TouristVatRefund.tsx
│   ├── Admin.tsx
│   ├── Auth.tsx
│   └── ...
├── lib/                # Utilities
│   ├── export-utils.ts
│   ├── invoice-helpers.ts
│   └── qr-utils.ts
└── types/              # TypeScript type definitions
    └── invoice.ts
```

**Standards Applied:**
- ✅ All TypeScript interfaces use `camelCase`
- ✅ All API service methods use `camelCase` for request/response
- ✅ Components are properly separated by responsibility
- ✅ Services abstract API calls from components

### 2.2 Backend Structure (`docs/backend/src/`)

```
docs/backend/src/
├── app.js              # Express app setup
├── config/
│   └── database.js     # MSSQL connection
├── middleware/
│   ├── auth.js         # JWT authentication
│   └── validation.js   # Request validation
├── routes/             # API route handlers
│   ├── auth.routes.js
│   ├── admin.routes.js
│   ├── users.routes.js
│   ├── buyers.routes.js
│   ├── pos-stores.routes.js
│   ├── invoice-requests.routes.js
│   ├── invoice-items.routes.js
│   ├── invoice-summaries.routes.js
│   ├── tourist-vat-refunds.routes.js
│   ├── registry.routes.js
│   └── short-invoices.routes.js
├── utils/
│   └── problem.js      # RFC7807 error format
└── migrations/         # SQL migration scripts
```

**Standards Applied:**
- ✅ All routes use Express + MSSQL (`query()` helper)
- ✅ Request/Response use `camelCase` (mapped from `snake_case` DB)
- ✅ Database queries use `snake_case` column names
- ✅ Helper functions map DB → API format consistently

---

## 3. Backend Endpoints Inventory

### 3.1 Authentication (`/api/auth`)

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - Login (returns JWT)
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/logout` - Logout
- `GET /api/auth/session` - Get current session
- `GET /api/auth/verify-email` - Email verification

### 3.2 Admin (`/api/admin`)

- `GET /api/admin/check` - Check if admin exists
- `POST /api/admin/setup` - Setup first admin
- `GET /api/admin/pending-users` - Get pending users (admin only)
- `POST /api/admin/users/:userId/approve` - Approve user (admin only)
- `POST /api/admin/users/:userId/reject` - Reject user (admin only)

### 3.3 Users (`/api/users`)

- `GET /api/users` - List all users (admin only)
- `GET /api/users/:userId` - Get user by ID
- `GET /api/users/:userId/role` - Get user roles
- `POST /api/users/:userId/roles` - Add role (admin only)
- `DELETE /api/users/:userId/roles` - Remove role (admin only)

### 3.4 Buyers (`/api/buyers`)

- `GET /api/buyers/search` - Search buyers
- `GET /api/buyers/:id` - Get buyer by ID
- `POST /api/buyers` - Create buyer profile

### 3.5 POS Stores (`/api/pos-stores`)

- `GET /api/pos-stores` - List stores (filtered by role)
- `POST /api/pos-stores` - Create store (admin only)
- `GET /api/pos-stores/validate/:posTaxId/:branchNo` - Validate store (public)
- `GET /api/pos-stores/:posTaxId/:branchNo` - Get store info
- `PUT /api/pos-stores/:storeId` - Update store
- `DELETE /api/pos-stores/:storeId` - Delete store (admin only)

### 3.6 Invoice Requests (`/api/invoice-requests`)

- `GET /api/invoice-requests` - List requests (with filters)
- `POST /api/invoice-requests` - Create request (public)
- `GET /api/invoice-requests/:id` - Get request by ID
- `GET /api/invoice-requests/:id/full` - Get full payload (for external)
- `PUT /api/invoice-requests/:id` - Update request (status, pdfUrl)

### 3.7 Invoice Items (`/api/invoice-items`)

- `GET /api/invoice-items/:invoiceId/items` - List items by invoice
- `GET /api/invoice-items/:itemId` - Get item by ID
- `PUT /api/invoice-items/:itemId` - Update item
- `DELETE /api/invoice-items/:itemId` - Delete item

### 3.8 Invoice Summaries (`/api/invoice-summaries`)

- `GET /api/invoice-summaries/:invoiceId/summary` - Get summary by invoice
- `PUT /api/invoice-summaries/:summaryId` - Update summary

### 3.9 Tourist VAT Refunds (`/api/tourist-vat-refunds`)

- `GET /api/tourist-vat-refunds` - List refunds (with filters)
- `GET /api/tourist-vat-refunds/:id` - Get refund by ID
- `GET /api/tourist-vat-refunds/:id/full` - Get full payload (for external)
- `POST /api/tourist-vat-refunds` - Create refund (public)
- `PUT /api/tourist-vat-refunds/:id` - Update refund (status, tracking)

### 3.10 Registry (`/api/registry`)

- `POST /api/registry/dbd-lookup` - DBD company lookup
- `POST /api/registry/rd-vat-lookup` - RD VAT lookup

### 3.11 Short Invoices (`/api/short-invoices`)

- `GET /api/short-invoices/check` - Check short invoice (public)

**Total: 11 route files, 30+ endpoints**

---

## 4. Code Cleanup Performed

### 4.1 Removed Debug Console Logs

**Files Cleaned:**
- `src/pages/Index.tsx` - Removed QR processing debug logs
- `src/pages/TouristVatRefund.tsx` - Removed QR processing debug logs
- `src/pages/InvoicePreview.tsx` - Removed PDF generation debug logs
- `src/services/buyer.service.ts` - Removed search debug logs
- `src/services/company-registry.service.ts` - Removed API call debug logs
- `src/components/steps/Step2BuyerProfile.tsx` - Removed search debug logs
- `src/components/steps/Step3Review.tsx` - Removed debug logs
- `src/components/steps/SuccessPage.tsx` - Improved error handling

**Kept:**
- `console.error()` for actual error logging (production-safe)
- Backend `console.error()` for error tracking
- Backend startup logs (connection status, server port)

### 4.2 Fixed TODO Comments

- ✅ `docs/backend/src/routes/auth.routes.js` - Updated email sending TODO with proper comment
- ✅ `src/pages/Admin.tsx` - Improved tourist refund detail view (removed TODO, added basic info display)

### 4.3 Mock Data Verification

**Result:** ✅ **No mock data found in production code**

- All data comes from:
  - MSSQL database (via `query()`)
  - API responses
  - User input
- Test files in `src/adapters/__tests__/` are excluded from production build

---

## 5. Naming Standard Compliance

### 5.1 Frontend / API / TypeScript

**✅ All compliant:**
- Request/Response fields: `camelCase` (e.g., `shortInvoiceNo`, `invoiceDate`, `posTaxId`, `maxBackdateDays`, `invoiceMode`)
- TypeScript interfaces: `camelCase` properties
- Service methods: `camelCase` parameters and return types

### 5.2 Database (MSSQL)

**✅ All compliant:**
- Table names: `snake_case` (e.g., `invoice_requests`, `tourist_vat_refunds`)
- Column names: `snake_case` (e.g., `short_invoice_no`, `invoice_date`, `max_backdate_days`, `invoice_mode`)
- Foreign keys: `snake_case` (e.g., `buyer_id`, `refund_id`)

### 5.3 Mapping Functions

**✅ All routes have mapping helpers:**
- `mapInvoiceRequestToResponse()` - Maps DB → API format
- `mapBuyerToResponse()` - Maps DB → API format
- `mapStoreToResponse()` - Maps DB → API format
- `mapTouristVatRefundToResponse()` - Maps DB → API format
- `mapTouristVatRefundItemToResponse()` - Maps DB → API format

---

## 6. Component & Service Separation

### 6.1 Components

**✅ Properly separated:**
- **UI Components** (`components/ui/`) - Base shadcn-ui components
- **Feature Components** (`components/`) - Business logic components
- **Step Components** (`components/steps/`) - Multi-step form steps
- **Page Components** (`pages/`) - Full page views

**No duplication found.**

### 6.2 Services

**✅ Properly separated:**
- Each service handles one domain:
  - `auth.service.ts` - Authentication
  - `admin.service.ts` - Admin operations
  - `buyer.service.ts` - Buyer profiles
  - `invoice.service.ts` - Invoice requests
  - `tourist-vat-refund.service.ts` - Tourist refunds
  - `pos-store.service.ts` - POS store operations
  - `company-registry.service.ts` - External registry lookups

**No duplication found.**

### 6.3 Adapters

**✅ Proper abstraction:**
- `IDataAdapter` interface defines contract
- `api-adapter.ts` - Custom Express backend implementation
- `supabase-adapter.ts` - Supabase implementation (optional/legacy)
- Frontend services use adapters via `dataAdapter` from `api-config`

---

## 7. Backend Web Service Completeness

### 7.1 Express + MSSQL Implementation

**✅ All endpoints use:**
- Express router (`express.Router()`)
- MSSQL via `query()` helper from `config/database.js`
- Proper error handling with `sendProblem()` (RFC7807)
- Authentication middleware (`authenticateToken`, `requireAdmin`, `requireAdminOrStoreOwner`)
- Validation middleware (`validators.*`)

### 7.2 CRUD Coverage

| Entity | Create | Read | Update | Delete | Notes |
|--------|--------|------|--------|--------|-------|
| Users | ✅ (register) | ✅ | ✅ (roles) | ✅ (roles) | User deletion not implemented (by design) |
| POS Stores | ✅ | ✅ | ✅ | ✅ | Full CRUD |
| Invoice Requests | ✅ | ✅ | ✅ | ❌ | Delete not allowed (audit trail) |
| Invoice Items | ✅ (via request) | ✅ | ✅ | ✅ | |
| Invoice Summaries | ✅ (via request) | ✅ | ✅ | ❌ | |
| Tourist Refunds | ✅ | ✅ | ✅ | ❌ | Delete not allowed (audit trail) |
| Tourist Refund Items | ✅ (via refund) | ✅ | ❌ | ❌ | Managed via parent refund |
| Buyers | ✅ | ✅ | ❌ | ❌ | Update/Delete not implemented (history preservation) |

**Note:** Missing DELETE operations are intentional for audit/compliance reasons.

---

## 8. Syntax & Lint Status

**✅ All files pass linting:**
- Frontend TypeScript: No linter errors
- Backend JavaScript: No syntax errors
- All route files validated with `node -c` equivalent checks

---

## 9. Summary

### ✅ Completed

1. **Code Organization:**
   - Components properly separated
   - Services properly abstracted
   - Adapters provide clean abstraction layer

2. **Naming Standards:**
   - 100% compliance with camelCase (API/Frontend) and snake_case (Database)
   - All mapping functions in place

3. **Backend Web Service:**
   - All endpoints implemented with Express + MSSQL
   - Proper authentication and authorization
   - Complete CRUD where applicable

4. **Code Cleanup:**
   - Removed unnecessary console.log statements
   - Fixed TODO comments
   - Verified no mock data in production code

5. **Documentation:**
   - `PROGRAM-SPEC.md` - Complete system specification
   - `api-spec.yaml` - OpenAPI specification
   - `mssql-schema.sql` - Complete database schema
   - This document - Code organization summary

### 📋 Deliverables

All code is production-ready and follows established standards. The system is ready for:
- Binary packaging
- Deployment
- Integration with external systems
- User acceptance testing

---

**Last Updated:** 2026-01-23  
**Version:** 1.0
