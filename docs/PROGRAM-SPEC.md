## Tax Invoice & Tourist VAT Refund System – Program Specification

Version: 1.0  
Tech Stack: React + TypeScript (Vite) + Express + MSSQL  

---

## 1. System Overview

This system provides:

- Public flows for requesting:
  - Standard tax invoices (e-tax / full tax invoice)
  - Tourist VAT Refund (e‑VRT)
- Admin console for:
  - Approving users and assigning roles
  - Managing POS stores and invoice modes
  - Reviewing and exporting invoice requests
  - Reviewing, updating and exporting tourist VAT refund requests
  - Editing invoice items and summaries
  - Viewing dashboards and reports
- REST API for:
  - Internal frontend consumption
  - External systems (via `/full` endpoints)

Conventions:

- **API / Frontend / JSON**: `camelCase`
- **Database (MSSQL)**: `snake_case`
- All mappings happen in Express route-layer helper functions.

Roles:

- `anonymous`
- `authenticated` (basic user)
- `store_owner`
- `admin`

---

## 2. Screen Inventory

| Code     | Name                                   | Route                 | Access         |
|----------|----------------------------------------|-----------------------|----------------|
| SCR-001  | Public Tax Invoice Request             | `/`                   | anonymous      |
| SCR-002  | Public Tourist VAT Refund (e‑VRT)      | `/tourist-vat-refund` | anonymous      |
| SCR-003  | Auth (Login)                           | `/auth`               | anonymous      |
| SCR-004  | Admin Setup (First Admin)              | `/admin-setup`        | anonymous      |
| SCR-005  | Admin Console                          | `/admin`              | admin/store    |
| SCR-006  | Invoice Preview (PDF viewer)           | `/invoice-preview`    | admin/store    |
| SCR-007  | Privacy Notice                         | `/privacy-notice`     | anonymous      |
| SCR-008  | Terms of Service                       | `/terms-of-service`   | anonymous      |
| SCR-009  | API Docs (Swagger UI / Redoc)          | `/api-docs`           | anonymous      |
| SCR-010  | Not Found                              | `*`                   | anonymous      |

Global:

- `LanguageSwitcher` + `LanguageContext` (languages: `th`, `en`, `zh`, `lo`, `my`).

---

## 3. Detailed Screen Specifications

### SCR-001 – Public Tax Invoice Request

- **Route**: `/`
- **Purpose**: Allow public users to request an electronic/full tax invoice based on a short POS invoice.
- **Steps**:
  1. Short invoice info (`Step1ShortInvoice`)
  2. Buyer profile (`Step2BuyerProfile`)
  3. Review & confirm (`Step3Review`)
  4. Success (`SuccessPage`)

#### 3.1.1 UI Components

- `ProgressBar` indicating current step.
- Step 1: fields for short invoice and store identification.
- Step 2: form to capture buyer data (individual / company).
- Step 3: static read-only summary.
- Success Page: confirmation + support contact.

#### 3.1.2 Data Model – Short Invoice

```ts
interface ShortInvoiceData {
  shortInvoiceNo: string;   // required
  invoiceDate: string;      // required, format YYYY-MM-DD
  amount: number;           // required, > 0
  posTaxId: string;         // required, 13-digit numeric
  branchNo: string;         // required, 5-digit numeric (e.g. '00000')
}
```

Validation:

- `shortInvoiceNo`: non-empty; pattern configurable per POS.
- `invoiceDate`:
  - Required.
  - Parsed as date-only; must satisfy store’s `max_backdate_days`:
    - `invoiceDate ∈ [today - maxBackdateDays, today]`
- `amount`: required, numeric, `> 0`.
- `posTaxId`: required, 13-digit numeric.
- `branchNo`: required, 5-digit numeric.

#### 3.1.3 Data Model – Buyer

```ts
type EntityType = 'individual' | 'company';

interface BuyerFormBase {
  entityType: EntityType;
  addressLine: string;
  villageNo?: string;
  road?: string;
  subDistrict: string;
  district: string;
  province: string;
  zipCode: string;
  phone: string;
  email: string;
}

interface IndividualBuyerForm extends BuyerFormBase {
  entityType: 'individual';
  fullName: string;
  citizenId: string; // 13 digits
}

interface CompanyBuyerForm extends BuyerFormBase {
  entityType: 'company';
  companyType: string;
  companyName: string;
  companyTaxId: string; // 13 digits
  branchNumber: string; // 5 digits
  branchName: string;
}

type BuyerFormData = IndividualBuyerForm | CompanyBuyerForm;
```

Validation:

- Shared:
  - `addressLine`, `subDistrict`, `district`, `province`, `zipCode`, `phone`, `email` required.
  - `zipCode`: 5 digits.
  - `phone`: 9–10 digits numeric.
  - `email`: valid email format.
- Individual:
  - `fullName`: required.
  - `citizenId`: required, 13 digits.
- Company:
  - `companyType`, `companyName`, `companyTaxId`, `branchNumber`, `branchName`: required.

#### 3.1.4 User Actions & Flow

1. User opens `/`.
2. Step 1:
   - Fill `shortInvoiceNo`, `invoiceDate`, `amount`, `posTaxId`, `branchNo`.
   - Optionally scan QR to prefill.
   - On “Next”: validate store, date, and duplicates via backend.
3. Step 2:
   - Select buyer type.
   - Search existing buyer profiles by tax ID/name.
   - Auto-fill via RD/DBD lookup if available.
   - Fill or adjust data.
4. Step 3:
   - Review all fields; confirm.
   - On “Confirm”: `POST /api/invoice-requests`.
5. On success: show SuccessPage with contact info.

#### 3.1.5 Loading / Empty / Error States

- Loading spinners during API calls per step.
- Validation errors:
  - Inline field messages.
  - Toast notifications for general errors (e.g. store inactive, date invalid).
- Network error:
  - Show generic retry message; keep form values.

#### 3.1.6 Role & Permissions

- Accessible by `anonymous`.
- Backend enforces:
  - Store must exist and be active.
  - Invoice date window.
  - No duplicate short invoice per store/branch.

---

### SCR-002 – Public Tourist VAT Refund (e‑VRT)

- **Route**: `/tourist-vat-refund`
- **Purpose**: Public flow to request VAT refund for tourists (e‑VRT).
- **Steps**:
  1. Short invoice
  2. Tourist info
  3. Items
  4. Review & submit

#### 3.2.1 Data Model

```ts
interface TouristShortInvoiceData {
  shortInvoiceNo: string;
  invoiceDate: string;     // YYYY-MM-DD
  posTaxId: string;
  branchNo: string;
}

interface TouristData {
  firstName: string;
  lastName: string;
  country: string;
  passportNo: string;
  passportExpiryDate?: string;
  entryDate?: string;
  exitDate?: string;
  email?: string;
}

interface TouristVatRefundItem {
  itemSequence: number;
  itemCode?: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  vatAmount: number;
  luxuryFlag: boolean;
  posNumber?: string;
}

interface TouristVatRefundRequest {
  shortInvoice: TouristShortInvoiceData;
  tourist: TouristData;
  items: TouristVatRefundItem[];
  invoiceNo: string;
  invoiceDate: string;
  totalAmount: number;
  channel: 'WEB' | 'LINE';
  oaId?: string;
  liffId?: string;
}
```

Validation:

- Same POS and date rules as SCR‑001.
- Store must have `invoice_mode ∈ {'tourist_only', 'both'}`.
- At least one item.
- `totalAmount` should match sum of items (within tolerance).

#### 3.2.2 Flow / States / Permissions

- Similar multi-step UX as SCR‑001.
- Public access.
- Backend ensures:
  - Store supports tourist mode.
  - Backdate logic via `max_backdate_days`.

---

### SCR-003 – Auth Screen

- **Route**: `/auth`
- **Purpose**: Login for admin/store owners.

Form:

```ts
interface LoginForm {
  email: string;
  password: string;
}
```

On submit:

- `POST /api/auth/login`
- Store `accessToken`, `refreshToken`, `expiresAt` in local storage.
- Redirect to `/admin` on success.

---

### SCR-004 – Admin Setup

- **Route**: `/admin-setup`
- **Purpose**: Create first admin in empty DB (API mode).

Form:

```ts
interface AdminSetupForm {
  email: string;
  password: string;
  fullName: string;
}
```

APIs:

- `GET /api/admin/check` → `{ adminExists: boolean }`
- `POST /api/admin/setup` → `{ userId: string }` (or error)

---

### SCR-005 – Admin Console (`/admin`)

Tabs:

1. Dashboard
2. User Management (admin only)
3. POS Stores
4. Invoice Requests
5. Tourist VAT Refunds
6. Monthly Reports
7. Edit Items/Summary

#### 3.5.1 Common Layout

- Header:
  - Title (`admin.title` via i18n)
  - Current user email + role badge
  - `LanguageSwitcher`
  - Logout button → clears tokens and navigates to `/auth`
- Main:
  - `Tabs` with `TabsList` + `TabsContent` for each section.

#### 3.5.2 Dashboard Tab

Purpose:

- Show high-level stats and charts for both tax invoices and tourist refunds.

Components:

- Store filter (admin only, via `Select`).
- Metric cards:
  - Today’s Requests (Tax + e‑VRT)
  - This Month Requests (Tax + e‑VRT)
  - Pending Requests (both)
  - This Month Total Amount (Tax + e‑VRT)
- Charts (Recharts):
  - 7-day bar chart (count & combined amount).
  - Status distribution pie (`pending`, `completed`, `failed`, `cancelled` + e‑VRT statuses).
  - 30-day amount trend line chart.

Data sources:

- `GET /api/invoice-requests`
- `GET /api/tourist-vat-refunds`

Permissions:

- `admin`: all stores (filter by `posTaxId`).
- `store_owner`: only own store’s data (backend filters by `req.user.posTaxId`).

#### 3.5.3 User Management Tab

Purpose:

- Admin-only management of user roles.

Data:

- `GET /api/users` (with roles)
- `GET /api/users/:userId/role`
- `POST /api/users/:userId/roles`
- `DELETE /api/users/:userId/roles`

UX:

- Table of users: email, fullName, roles, actions.
- Dialog to add/remove `admin` or `store_owner` roles and assign `posTaxId`.

Permissions:

- `admin` only.

#### 3.5.4 POS Stores Tab

Purpose:

- Maintain POS store master data and invoice modes.

APIs:

- `GET /api/pos-stores`
- `POST /api/pos-stores`
- `GET /api/pos-stores/:posTaxId/:branchNo`
- `PUT /api/pos-stores/:storeId`
- `DELETE /api/pos-stores/:storeId`

Fields:

```ts
interface PosStoreData {
  id: string;
  posTaxId: string;
  storeName: string;
  branchNumber: string;
  branchName: string;
  addressLine: string;
  villageNo?: string;
  road?: string;
  subDistrict: string;
  district: string;
  province: string;
  zipCode: string;
  phone?: string;
  email?: string;
  invoiceType: 'e_tax_invoice' | 'full_tax_invoice';
  invoiceMode: 'tax_only' | 'tourist_only' | 'both';
  supportMessage?: string;
  logoUrl?: string;
  termsAndConditions?: string;
  warrantyPolicy?: string;
  maxBackdateDays: number; // 0–365
  isActive: boolean;
}
```

Permissions:

- `admin`: full CRUD.
- `store_owner`: view own stores (optional edit, depending on policy).

#### 3.5.5 Invoice Requests Tab

Purpose:

- Browse, filter, export, and preview invoice requests.

APIs:

- `GET /api/invoice-requests`
- `GET /api/invoice-requests/:id`
- `GET /api/invoice-requests/:id/full`
- `GET /api/invoice-items/:invoiceId/items`
- `GET /api/invoice-summaries/:invoiceId/summary`
- `PUT /api/invoice-requests/:id` (update status/pdfUrl)

Key UX:

- Filters:
  - Short invoice no
  - Invoice date range
  - Requester name
  - Status
  - Created date range
- Table columns:
  - ShortInvoiceNo, InvoiceDate, BuyerName, BuyerTaxId, StoreName, Status, CreatedAt
- Actions:
  - View → build `invoiceData`, store in `sessionStorage`, navigate to `/invoice-preview`.
  - Export CSV (via `exportInvoiceRequestsToCSV`).

Permissions:

- `admin`: all.
- `store_owner`: own store’s data only.

#### 3.5.6 Tourist VAT Refunds Tab

Purpose:

- Browse & manage tourist VAT refunds (e‑VRT).

APIs:

- `GET /api/tourist-vat-refunds`
- `GET /api/tourist-vat-refunds/:id`
- `GET /api/tourist-vat-refunds/:id/full`
- `PUT /api/tourist-vat-refunds/:id`

UX:

- Filter by store and status.
- Table columns:
  - ShortInvoiceNo, InvoiceDate, StoreName, TouristName, PassportNo, Country, TotalAmount, Status, CreatedAt, Actions.
- Actions:
  - View detail (future extension: show full payload).
  - Export CSV (via `exportTouristVatRefundsToCSV`).

Permissions:

- `admin`: all.
- `store_owner`: own stores only.

#### 3.5.7 Reports Tab

Purpose:

- Monthly summary of invoice requests by store.

APIs:

- Reuses `GET /api/invoice-requests` with date range.

UX:

- Month selector (last 12 months).
- Summary table:
  - Store, TotalCount, TotalAmount.

#### 3.5.8 Edit Data Tab

Purpose:

- Admin-only correction of invoice items and summary.

APIs:

- `GET /api/invoice-items/:invoiceId/items`
- `PUT /api/invoice-items/:itemId`
- `DELETE /api/invoice-items/:itemId`
- `GET /api/invoice-summaries/:invoiceId/summary`
- `PUT /api/invoice-summaries/:summaryId`

---

### SCR-006 – Invoice Preview

- **Route**: `/invoice-preview`
- **Purpose**: Render and download invoice PDF using `@react-pdf/renderer` and `react-pdf`.
- **Data Source**: `sessionStorage['invoiceData']` set by Admin screen.

States:

- `loading`: generating PDF.
- `error`: missing/invalid data.
- `pdfUrl`: object URL for preview.

Actions:

- Back to `/admin`.
- Download PDF.

Permissions:

- `admin` and `store_owner` (via `ProtectedRoute`).

---

## 4. Backend Logical Data Model

### 4.1 Core Tables

- `profiles` – user accounts and approval status.
- `user_roles` – mapping users to roles and their POS tax IDs.
- `pos_stores` – POS stores.
- `buyer_profiles` – persistent buyer data (individual/company).
- `invoice_requests` – main invoice request records.
- `invoice_items` – line items.
- `invoice_summaries` – header totals.
- `tourist_vat_refunds` – tourist VAT refund requests.
- `tourist_vat_refund_items` – items for tourist refunds.

See `docs/mssql-schema.sql` and migration files for precise DDL.

Relationships:

- `profiles` 1..* `user_roles`
- `pos_stores` 1..* `invoice_requests`
- `buyer_profiles` 1..* `invoice_requests`
- `invoice_requests` 1..* `invoice_items`
- `invoice_requests` 1..1 `invoice_summaries`
- `pos_stores` 1..* `tourist_vat_refunds`
- `tourist_vat_refunds` 1..* `tourist_vat_refund_items`

---

## 5. API Contract (High-Level)

> Detailed OpenAPI is in `docs/api-spec.yaml`. This section summarizes the main contracts.

### 5.1 Auth

- `POST /api/auth/login` → `{ accessToken, refreshToken, expiresAt }`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET  /api/auth/session`

### 5.2 POS Stores

- `GET    /api/pos-stores`
- `POST   /api/pos-stores`
- `GET    /api/pos-stores/validate/:posTaxId/:branchNo`
- `GET    /api/pos-stores/:posTaxId/:branchNo`
- `PUT    /api/pos-stores/:storeId`
- `DELETE /api/pos-stores/:storeId`

### 5.3 Invoice Requests

- `GET  /api/invoice-requests`
- `POST /api/invoice-requests`
- `GET  /api/invoice-requests/:id`
- `GET  /api/invoice-requests/:id/full`
- `PUT  /api/invoice-requests/:id`

### 5.4 Invoice Items / Summaries

- `GET    /api/invoice-items/:invoiceId/items`
- `GET    /api/invoice-items/:itemId`
- `PUT    /api/invoice-items/:itemId`
- `DELETE /api/invoice-items/:itemId`
- `GET    /api/invoice-summaries/:invoiceId/summary`
- `PUT    /api/invoice-summaries/:summaryId`

### 5.5 Tourist VAT Refunds

- `GET  /api/tourist-vat-refunds`
- `GET  /api/tourist-vat-refunds/:id`
- `GET  /api/tourist-vat-refunds/:id/full`
- `POST /api/tourist-vat-refunds`
- `PUT  /api/tourist-vat-refunds/:id`

### 5.6 Registry / External Lookups

- `POST /api/registry/dbd-lookup`
- `POST /api/registry/rd-vat-lookup`

---

## 6. Naming & Data Conventions

- API/TS: `camelCase` for all keys and type properties.
- DB: `snake_case` for tables and columns.
- Status fields: strings with small enums (e.g. `pending`, `completed`, `failed`, `cancelled` etc.).
- Dates:
  - Date-only fields: `YYYY-MM-DD` in JSON, `DATE` in DB.
  - Timestamps: ISO strings with timezone (`createdAt`, `updatedAt`).
- Currency:
  - Use `number` in JSON; decimal in DB.
  - Formatting (e.g. `th-TH` locale) is UI-only.

---

## 7. Roles & Permissions (Summary)

| Area                | Anonymous | User/Auth | Store Owner        | Admin             |
|---------------------|-----------|-----------|--------------------|-------------------|
| Public invoice flow | ✔         | ✔         | ✔                  | ✔                 |
| e‑VRT flow          | ✔         | ✔         | ✔                  | ✔                 |
| Auth management     | ✖         | ✔ (session/logout) | ✔          | ✔                 |
| Admin setup         | ✔ (if no admin) | ✖ | ✖               | ✖                 |
| Admin dashboard     | ✖         | ✖         | own store only     | all stores        |
| User management     | ✖         | ✖         | ✖                  | ✔                 |
| POS stores          | ✖         | ✖         | view own (option)  | full CRUD         |
| Invoice requests    | ✖         | ✖         | own store only     | all stores        |
| Tourist refunds     | ✖         | ✖         | own store only     | all stores        |
| Edit items/summary  | ✖         | ✖         | ✖                  | ✔                 |

This document serves as an implementation-ready specification for developers working on the existing system, without requiring UI mockups. All details should be cross-checked with `docs/api-spec.yaml` and `docs/mssql-schema.sql` for exact schemas and constraints.

