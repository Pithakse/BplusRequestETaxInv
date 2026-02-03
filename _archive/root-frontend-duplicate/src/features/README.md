## Feature-based structure (logical)

This project is gradually organized in a **feature-based** way.
Existing folders like `pages`, `components`, and `services` are still used,
but the `features` folder defines the **logical grouping by domain**.

### Feature groups

- **Auth (`features/auth`)**
  - Login / registration UI
  - Auth context and hooks
  - Auth service and adapters

- **Invoice (`features/invoice`)**
  - Public short invoice flow and buyer profile steps
  - Invoice request creation and validation
  - Invoice preview and PDF generation
  - Export / reporting helpers for invoices

- **Admin (`features/admin`)**
  - Admin dashboard
  - User & role management
  - POS store management
  - Invoice management (list, edit items & summaries)

- **Public (`features/public`)**
  - Landing page
  - Terms of service
  - Privacy notice
  - API documentation page

### Current mapping (physical → feature)

- `src/pages/Auth.tsx` → `features/auth`
- `src/contexts/AuthContext.tsx` → `features/auth`
- `src/services/auth.service.ts` → `features/auth`

- `src/pages/Index.tsx` → `features/invoice` / `features/public`
- `src/components/steps/*` → `features/invoice`
- `src/services/invoice.service.ts` → `features/invoice`
- `src/components/InvoiceDashboard.tsx` → `features/admin` + `features/invoice`
- `src/components/InvoicePDF.tsx` → `features/invoice`
- `src/components/InvoiceReportCard.tsx` → `features/admin`
- `src/lib/invoice-helpers.ts` → `features/invoice`
- `src/lib/export-utils.ts` → `features/invoice`

- `src/pages/Admin.tsx` → `features/admin`
- `src/pages/AdminSetup.tsx` → `features/admin`
- `src/services/admin.service.ts` → `features/admin`
- `src/services/pos-store.service.ts` → `features/admin`
- `src/components/StoreDialog.tsx` → `features/admin`
- `src/components/ItemEditDialog.tsx` → `features/admin`
- `src/components/SummaryEditDialog.tsx` → `features/admin`

- `src/pages/ApiDocs.tsx` → `features/public`
- `src/pages/PrivacyNotice.tsx` → `features/public`
- `src/pages/TermsOfService.tsx` → `features/public`

Over time, code can be **moved physically** into folders under `features/*`
while keeping the same public APIs, but this mapping file is the single
source of truth for which files belong to which domain.

