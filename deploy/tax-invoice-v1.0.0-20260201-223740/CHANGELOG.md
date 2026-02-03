# CHANGELOG

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)

---

## [1.5.0] - 2026-02-01

### Changed

- **Admin UI**
  - เมนูหลักเปลี่ยนจาก Top Menu เป็น **Side Menu** (เมนูด้านซ้าย)
  - Title bar (แถบหัวข้อ) Admin และ Side Menu ใช้พื้นหลังสีฟ้า (bg-primary) เหมือนหน้าแรก
  - ปุ่มเปลี่ยนภาษาบน Title bar ปรับสีตัวหนังสือให้อ่านชัดบนพื้นหลังสีฟ้า
  - รองรับ Responsive บน PC, Tablet, Mobile
- **Auth (หน้า Admin Login)**
  - ไม่มีปุ่มเลือกภาษา — แสดงข้อความแบบ **ไทย-อังกฤษ (bilingual)** ตลอด เพื่อให้ผู้ใช้ทุกภาษาอ่านเข้าใจได้
- **Delivery Package**
  - เพิ่ม USER-MANUAL.md, TESTING-GUIDE.md ในชุดส่ง
  - อัปเดตคู่มือและ DELIVERY-CHECKLIST

### Removed

- Root frontend duplicate ย้ายไป `_archive/root-frontend-duplicate/` — ใช้เฉพาะ `frontend/` เป็น source หลัก

---

## [1.4.0] - 2026-01-31

### Added

- **Tester Delivery – No Source Code**
  - Backend bundle: `backend/build.js` (esbuild) สร้าง `dist/app.js` สำหรับส่งมอบโดยไม่รวม source
  - Standalone migration runner: `backend/scripts/run-migrate.js` อ่านจาก `migrations/*.sql` (ใช้กับชุดส่ง Tester)
  - Backend package.json: scripts `bundle`, `start:dist`, `migrate:dist` สำหรับ build และชุดส่ง

### Changed

- **Scripts**
  - `scripts/build-backend-binary.ps1`: ค่าเริ่มต้น build แบบ no-source (dist + migrations + scripts); ใช้ `-IncludeSource` ถ้าต้องการรวม src/
  - `scripts/deploy-backend.ps1`: รองรับทั้ง layout มี src และ layout มี dist/migrations/scripts
  - `scripts/create-delivery-package.ps1`: คัดลอก migrations 001–009 ทั้งหมด; อัปเดต README และ DELIVERY-CHECKLIST สำหรับ no-source
- **Docs**
  - `docs/BINARY-DELIVERY-GUIDE.md`: ชุดส่ง Tester ไม่ส่ง source — Frontend เฉพาะ dist; Backend เฉพาะ dist + migrations + scripts
  - `docs/BINARY-DELIVERY-INDEX.md`, `docs/BINARY-PREPARATION-GUIDE-TH.md`: เน้นไม่ส่ง source code
  - `docs/DEPLOYMENT.md`, `docs/INSTALLATION-GUIDE-IIS-MSSQL.md`: รองรับชุดส่ง Tester (dist, migrations, scripts)
  - `docs/MIGRATION-AND-SCRIPTS.md`: เพิ่ม migrations 009; อธิบายชุดพัฒนา vs ชุดส่ง Tester (no source)
  - `docs/mssql-schema.sql`: อ้างอิง migrations 001–009

---

## [1.3.0] - 2026-01-23

### Changed (Documentation & Scripts)

- **คู่มือและเอกสารอัปเดตให้ทันสมัย**
  - **docs/api-spec.yaml** (v1.5.0): อัปเดต description เป็น Express+MSSQL เท่านั้น; Profile notify-settings ใช้ `lineEnabled`, `notifyEvents`, `phone` (ไม่ใช้ LINE Notify token); เพิ่ม event `daily_summary_sms`, `no_activity_alert_sms`
  - **docs/mssql-schema.sql** (v2.2.0): เพิ่มคอลัมน์ใน `profiles` — `line_user_id`, `notify_events`, `phone`; เพิ่ม index `IX_profiles_line_user_id`
  - **docs/DATABASE-SCHEMA.md**: เขียนใหม่สำหรับ MSSQL เท่านั้น อ้างอิง mssql-schema.sql และ migrations 001–008
  - **docs/MIGRATION-AND-SCRIPTS.md**: คู่มือใหม่ — รายการ Backend scripts (migrate, daily-notify), วิธีลบของเดิมเพื่อทดสอบใหม่ (Fresh DB), Daily Notify cron, scripts โฟลเดอร์ `scripts/`
  - **docs/INSTALLATION-GUIDE-IIS-MSSQL.md**: อัปเดตขั้นตอนรัน Schema เป็น migrations 001–008; เพิ่มหัวข้อ "ลบของเดิม เพื่อทดสอบใหม่" ชี้ไป MIGRATION-AND-SCRIPTS.md

### Fixed

- Profile GET/PATCH ใน api-spec สอดคล้องกับ Backend จริง (lineEnabled, phone, notify events รวม SMS)

---

## [1.2.0] - 2026-01-23

### Added

- **Document Upload & Download for Requesters**
  - New migration `007_add_request_document.sql`:
    - Added `document_file_path`, `document_file_name`, `document_uploaded_at` columns to `invoice_requests` and `tourist_vat_refunds` tables
    - Allows storing uploaded delivery documents for requester download
  - New endpoints:
    - `POST /api/invoice-requests/:id/document` - Upload delivery document (Admin/Store Owner)
    - `POST /api/tourist-vat-refunds/:id/document` - Upload delivery document (Admin/Store Owner)
    - `GET /api/public/request-document` - Download document (public, no auth)
  - Frontend Admin: Added "อัปโหลดเอกสาร" button in invoice requests and tourist VAT refunds tables
  - File upload supports PDF and images (max 20MB), stored in `backend/uploads/documents/`
  - When requester scans QR code again, they can download the document if it's been uploaded

- **Request Status API for QR Rescan**
  - New endpoint `GET /api/short-invoices/status`:
    - Returns `exists`, `requestType`, `status`, `hasDocument`, `downloadUrl`
    - Checks both `invoice_requests` and `tourist_vat_refunds` tables
    - Used when requester scans QR code again to check status
  - Frontend: Updated QR scan flow to show:
    - "กำลังดำเนินการ" message if request exists but document not ready
    - Download link if document is ready

- **System Owner Notifications**
  - New environment variables:
    - `SYSTEM_OWNER_LINE_NOTIFY_TOKEN` - LINE Notify token for system owner daily summary
    - `SYSTEM_OWNER_EMAIL` - Email for system owner monthly summary
  - Daily notification job now sends:
    - LINE Notify to System Owner: End-of-day summary for all stores (by tax ID)
    - Email to System Owner: Monthly summary by day, by store (by tax ID)
  - Updated `backend/src/jobs/daily-notify.job.js`:
    - `runDailySummaryLineOwner()` - Sends LINE summary to system owner
    - `runDailySummaryEmailOwner()` - Sends email summary to system owner
  - Updated `backend/src/services/notify.service.js`:
    - Added `getAllStores()` function to get all active stores (not just those with managers)

- **Profile Notification Settings API**
  - New endpoints:
    - `GET /api/profile/notify-settings` - Get current user's notification settings (lineEnabled, notifyEvents, phone)
    - `PATCH /api/profile/notify-settings` - Update notify events and optional phone (Line OA linked via Dashboard; Line Notify removed)
  - Frontend Admin: Added "การแจ้งเตือน" tab; Line OA only; optional SMS (Web Hook) with phone field
  - Supports events: `daily_summary_line`, `daily_summary_email`, `daily_summary_sms`, `no_activity_alert_line`, `no_activity_alert_sms`

### Changed

- **API Specification**
  - Updated `docs/api-spec.yaml` to version 1.4.0
  - Added new endpoints and schemas for document upload/download and notification settings
  - Added `documentFilePath`, `documentFileName`, `documentUploadedAt` fields to `InvoiceRequest` and `TouristVatRefund` schemas

- **Database Schema**
  - Updated `docs/mssql-schema.sql` to version 2.1.0
  - Added document upload columns to `invoice_requests` and `tourist_vat_refunds` tables

### Dependencies

- Added `multer` package for file upload handling in backend

---

## [1.1.0] - 2026-01-20

### Added

- **Admin Approval System & MSSQL Schema Alignment**
  - `docs/mssql-schema.sql` and MSSQL migrations updated to include admin approval fields on `profiles`:
    - `is_approved BIT NOT NULL DEFAULT 0`
    - `approved_by UNIQUEIDENTIFIER NULL`
    - `approved_at DATETIME2 NULL`
    - `rejection_reason NVARCHAR(1000) NULL`
    - Indexes: `IX_profiles_is_approved`, `IX_profiles_email_verified`
  - New migration `docs/backend/src/migrations/002_add_admin_approval.sql`:
    - Adds the above columns and indexes to existing databases.
    - Auto‑approves existing admin users.
  - `docs/backend/src/routes/auth.routes.js`:
    - `POST /api/auth/register` now supports optional `role` + `posTaxId` for requesting `store_owner` role.
    - New users are created with `email_verified = 0`, `is_approved = 0` by default.
    - Admin users (created via `/api/admin/setup`) are auto‑verified and auto‑approved.
    - `POST /api/auth/login` enforces both `email_verified = 1` and `is_approved = 1` for non‑admin users.
    - `GET /api/auth/verify-email`:
      - Admin users → `email_verified = 1`, `is_approved = 1`, `approved_at = GETDATE()`.
      - Regular users → `email_verified = 1`, `is_approved = 0` (pending admin approval).
  - `docs/backend/src/routes/admin.routes.js`:
    - `GET /api/admin/pending-users` returns users with verified email but `is_approved = 0` (non‑admin only).
    - `POST /api/admin/users/:userId/approve` marks user as approved and records `approved_by` / `approved_at`.
    - `POST /api/admin/users/:userId/reject` records `rejection_reason` and keeps `is_approved = 0`.

- **DBD / RD VAT Lookup via Backend (No Supabase Dependency)**
  - New Express route file: `docs/backend/src/routes/registry.routes.js`:
    - `POST /api/registry/dbd-lookup`:
      - Calls DBD Open API directly from backend with retry logic and maps fields to `CompanyRegistrationInfo`.
    - `POST /api/registry/rd-vat-lookup`:
      - Calls RD VAT SOAP Service directly with retry/timeout handling and maps XML to `CompanyRegistrationInfo`.
  - `docs/backend/src/app.js`:
    - Mounted new routes under `/api/registry`.
  - `src/services/company-registry.service.ts`:
    - Updated to use `VITE_API_BASE_URL` and call the new backend routes instead of Supabase Edge Functions.

- **Invoice Requests: Buyer Auto‑Creation & Store Join (MSSQL)**
  - `docs/backend/src/routes/invoice-requests.routes.js`:
    - `POST /api/invoice-requests`:
      - If `buyerId` is not provided but `buyer` object is present, a new record is inserted into `buyer_profiles`:
        - Supports both `individual` and `company` entity types.
        - Ensures `buyer_id` on `invoice_requests` is always linked to a real buyer profile.
    - `GET /api/invoice-requests`:
      - Now joins both `buyer_profiles` and `pos_stores` to return enriched data:
        - `buyer` (camelCase buyer profile).
        - `posStores` / `store` (POS store info in camelCase).
      - Response shape is aligned with existing frontend expectations (Admin page, CSV export).

- **API Mode as Default (MSSQL‑First Configuration)**
  - `src/lib/api-config.ts`:
    - Default mode is now **Custom API (MSSQL)**.
    - Supabase mode is only enabled when `VITE_USE_SUPABASE='true'`.
    - Supabase adapters (`SupabaseAdapter`, `SupabaseAuthAdapter`) are lazy‑loaded only when needed.
  - `src/integrations/supabase/client.ts` and `src/lib/supabase-anon.ts`:
    - Guarded against missing `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` by returning `null` clients when not configured.
  - `src/pages/AdminSetup.tsx` and `src/pages/Auth.tsx`:
    - UI updated to show MSSQL/API mode only; Supabase‑specific mode text removed.

- **Naming Standard v1.2**
  - Updated `docs/NAMING-STANDARD.md` with unified conventions across layers:
    - Request/Response: `camelCase`
    - Database: `snake_case`
    - React Components: `PascalCase`, hooks/services: `camelCase`
    - REST endpoints: `kebab-case` with plural nouns
  - Defined standard API envelopes:
    - List: `{ success, data, pagination, filters }`
    - Single: `{ success, data }`
  - Added DateTime and API versioning policy (`/api/v1/`, `/api/v2/`).
  - Added multi-language guidelines for TH/EN/ZH/LO/MY.

- **RFC7807 Problem Details (Backend & Edge Functions)**
  - New utility `docs/backend/src/utils/problem.js`:
    - `buildProblem()` and `sendProblem()` helpers to generate/send RFC7807 responses.
  - All Express route files under `docs/backend/src/routes/*.routes.js` now use `sendProblem()` instead of ad‑hoc `{ error }` JSON.
  - All Supabase Edge Functions:
    - `supabase/functions/get-invoice-requests/index.ts`
    - `supabase/functions/get-pos-store-summary/index.ts`
    - `supabase/functions/dbd-lookup/index.ts`
    - `supabase/functions/rd-vat-lookup/index.ts`
    - Now return RFC7807 errors with `application/problem+json`.

- **Email Verification & Roles (Custom API Mode / MSSQL)**
  - MSSQL schema updates:
    - Added `email_verified`, `verification_token`, `verification_expires_at` columns to `profiles`.
  - `docs/backend/src/routes/auth.routes.js`:
    - Implemented registration with email verification token.
    - Implemented `/api/auth/verify-email` endpoint.
    - Enforced verified email on login.
  - `docs/backend/src/middleware/auth.js`:
    - `authenticateToken` now checks `email_verified` before granting access.
  - Roles:
    - General user (no login, QR flow).
    - Store manager (requires email verification + approval by System Owner).
    - System Owner (email verification + self‑approval, full access).

- **API Documentation & Integration Guides**
  - `docs/api-spec.yaml`:
    - Aligned all schemas with Naming Standard v1.2 (`camelCase`).
    - Updated EdgeInvoiceRequestsResponse / EdgeStoreSummaryResponse to use standard envelopes.
    - Introduced `ErrorResponse` schema fully aligned with RFC7807.
    - Added `/api/auth/verify-email` specification.
  - `docs/API-INTEGRATION.md`:
    - Updated cURL examples with `camelCase` query parameters and response envelopes.
    - Documented RFC7807 error format and common error types.
  - `docs/AUTH-GUIDE.md`:
    - Detailed flows for:
      - Supabase Auth mode.
      - Custom API Auth + MSSQL (incl. email verification).
    - Standardized error format section (RFC7807).
  - `docs/QA-PROTOCOL.md` and related testing docs:
    - Revised to reflect new API behaviour, naming, and error handling.

- **Postman Collections**
  - `docs/postman/TaxInvoice.postman_collection.json`:
    - Updated Admin setup error example to RFC7807 format (matches Express backend `sendProblem`).
    - Ensured request/response payloads use `camelCase` according to Naming Standard v1.2.
  - `docs/postman/EdgeFunctions.postman_collection.json`:
    - Upgraded description to Naming Standard **v1.2**.
    - DBD Lookup & RD VAT Lookup:
      - Success responses updated to match Edge Functions and `ApiDocs.tsx` (field names in `camelCase`).
      - Error examples converted to RFC7807 with `type`, `title`, `status`, `detail`, `instance`, and `errors` where applicable.

- **Frontend Architecture & Documentation**
  - `src/features/*/index.ts`:
    - Created feature entry points for `auth`, `invoice`, `admin`, and `public`.
  - `src/features/README.md`:
    - Documented feature‑based folder structure and mapping from logical features to components/services/pages.
  - Root `README.md`:
    - Rewritten with:
      - Tech stack overview.
      - Feature-based architecture explanation.
      - Supabase vs MSSQL (Custom API Mode) switching instructions.
      - Developer setup (npm, dev server, etc.).

- **Multi-language Support (5 Languages)**
  - `src/contexts/LanguageContext.tsx`:
    - `Language` type extended to `th`, `en`, `zh`, `lo`, `my`.
    - Implemented translation fallback chain: current → English → Thai → key.
    - Prepared translation maps for all 5 languages (placeholders for ZH/LO/MY).
  - `src/components/LanguageSwitcher.tsx`:
    - Updated to cycle through 5 languages with clear labels.
  - `src/pages/Index.tsx`:
    - Added global LanguageSwitcher in the top‑right header for all invoice request steps.

- **Address Input & Validation**
  - `src/components/steps/Step2BuyerProfile.tsx`:
    - Implemented cascading dropdowns using `thailand-address-helper.ts` and `thailand-geography.json`:
      - Province → filters Districts.
      - District → filters Sub‑districts.
      - Sub‑district → auto‑fills `zipCode` (editable).
    - Added validation to require `province`, `district`, `subDistrict`, and `zipCode` for both individual and company buyers.

### Changed
- **Invoice helpers & adapters**
  - `src/lib/invoice-helpers.ts`:
    - Removed redundant Supabase data access functions; file now focuses purely on UI/formatting helpers.
  - Adapters updated to respect Naming Standard v1.2 for all request/response shapes.

- **UI: API Documentation Page**
  - `src/pages/ApiDocs.tsx`:
    - Updated all Edge Function sections:
      - cURL examples now use `camelCase` query parameters.
      - Success responses use standardized envelopes (`success`, `data`, `pagination`, `filters`).
      - Error responses use RFC7807 examples matching actual Edge Function implementations.
    - Synced database schema snippets with current Supabase migration definitions.

### Security
- `npm audit` run on 2026‑01‑20:
  - Non‑breaking vulnerabilities automatically fixed.
  - Remaining `esbuild` / `vite`‑related moderate issues documented; `npm audit fix --force` intentionally deferred to avoid breaking build just before testing.

### Known / Pending
- Email sending (SMTP/service) for:
  - Verification links.
  - Final full tax invoice PDFs.
- UI translations:
  - ZH/LO/MY translation maps still require real content.
- Automated tests:
  - Recommended to add integration/e2e tests for:
    - QR → full tax invoice flow (public user).
    - Store manager & System Owner workflows (roles, approvals, email verification).

---

## [1.0.0] - 2026-01-17

### Added
- **NAMING-STANDARD.md**: API & Data Naming Standard document (13 sections)
- **EdgeFunctions.postman_collection.json**: Complete Postman collection for Edge Functions testing

### Changed

#### Frontend Components (camelCase)
- `src/types/invoice.ts` - All interfaces use camelCase fields
- `src/adapters/types.ts` - PosStoreData, InvoiceItemData, InvoiceSummaryData with camelCase
- `src/components/StoreDialog.tsx` - Form fields using camelCase
- `src/components/ItemEditDialog.tsx` - Invoice item editing with camelCase
- `src/components/SummaryEditDialog.tsx` - Summary editing with camelCase
- `src/components/InvoiceReportCard.tsx` - Report display with camelCase

#### Edge Functions (Query Parameters → camelCase)
- `supabase/functions/get-invoice-requests/index.ts`
  - `pos_tax_id` → `posTaxId`
  - `branch_no` → `branchNo`
  - `start_date` → `startDate`
  - `end_date` → `endDate`
  - `buyer_tax_id` → `buyerTaxId`
  
- `supabase/functions/get-pos-store-summary/index.ts`
  - `pos_tax_id` → `posTaxId`
  - `branch_no` → `branchNo`
  - `start_date` → `startDate`
  - `end_date` → `endDate`

#### Database Functions (Parameter Naming Fix)
- `get_pos_store_summary(p_pos_tax_id, p_branch_number, p_start_date, p_end_date)`
- `get_pos_store_summary_daily(p_pos_tax_id, p_branch_number, p_start_date, p_end_date)`
  - Fixed: `p_branch_no` → `p_branch_number` (matches column name)

#### Documentation Updates
- `docs/api-spec.yaml` - Updated to version 1.3.0
  - Added Edge Functions endpoints specification
  - Added EdgeInvoiceRequestsResponse schema
  - Added EdgeStoreSummaryResponse schema
  - Added DBDLookupResponse schema
  - Added RDVatLookupResponse schema
  
- `docs/postman/EdgeFunctions.postman_collection.json`
  - Added Naming Standard v1.0 description
  - Updated all request examples with camelCase parameters
  - Added example responses

### Security

#### RLS Policy Improvements
- **buyer_profiles INSERT policy** (Migration: 20260117024025)
  - Removed overly permissive `WITH CHECK (true)`
  - Added validation for required fields:
    - `entity_type`, `address_line`, `sub_district`, `district`, `province`
    - `zip_code` (length = 5)
    - `phone` (length >= 9)
    - `email` (length >= 5)
  - Added `pos_tax_id` validation (must reference active store)
  - Added company validation (requires 13-digit `company_tax_id`)

### Tested & Verified
- ✅ Admin Login functionality
- ✅ Store Management (Load, Create, Edit, Delete)
- ✅ Invoice Management (Load, View Items, View Summary)
- ✅ Edit Store Dialog
- ✅ Edit Invoice Items Dialog
- ✅ Edit Invoice Summary Dialog
- ✅ Edge Function: get-invoice-requests (HTTP 200, camelCase response)
- ✅ Edge Function: get-pos-store-summary mode=total (HTTP 200, camelCase response)
- ✅ Edge Function: get-pos-store-summary mode=daily (HTTP 200, camelCase response)

### Known Issues / Recommendations
- **Leaked Password Protection**: Recommend enabling in Backend Settings → Auth → Security
  - This prevents sign-up with passwords known to be compromised

---

## Naming Convention Summary

| Layer | Convention | Example |
|-------|------------|---------|
| API Query Params | camelCase | `posTaxId`, `startDate` |
| API Response Fields | camelCase | `invoiceDate`, `storeName` |
| TypeScript Types | camelCase | `branchNumber`, `isActive` |
| Database Tables | snake_case | `pos_stores`, `invoice_requests` |
| Database Columns | snake_case | `pos_tax_id`, `branch_number` |
| Database Functions | snake_case params | `p_pos_tax_id`, `p_branch_number` |

---

## Migration Files

| Date | Migration ID | Description |
|------|--------------|-------------|
| 2026-01-17 | 20260117023846 | Drop old database functions |
| 2026-01-17 | 20260117023805 | Recreate functions with correct param names |
| 2026-01-17 | 20260117024025 | Secure buyer_profiles INSERT RLS policy |

---

## Files Modified

### Core Types
- `src/types/invoice.ts`
- `src/adapters/types.ts`

### Components
- `src/components/StoreDialog.tsx`
- `src/components/ItemEditDialog.tsx`
- `src/components/SummaryEditDialog.tsx`
- `src/components/InvoiceReportCard.tsx`

### Edge Functions
- `supabase/functions/get-invoice-requests/index.ts`
- `supabase/functions/get-pos-store-summary/index.ts`

### Documentation
- `docs/NAMING-STANDARD.md` (New)
- `docs/api-spec.yaml` (Updated to v1.3.0)
- `docs/postman/EdgeFunctions.postman_collection.json` (Updated)
- `docs/CHANGELOG.md` (New)
