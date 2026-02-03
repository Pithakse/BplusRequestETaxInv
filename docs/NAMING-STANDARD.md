# API & Data Naming Standard v1.2 (Project Standard)

สำหรับโครงการ Bplus e-Tax Invoice Request  
(Web App ↔ API ↔ Database (MSSQL/Supabase) ↔ External Services)

## 0) วัตถุประสงค์

กำหนดมาตรฐานกลางเพื่อแก้ปัญหา:

* บางคนใช้ `camelCase` บางคนใช้ `snake_case`
* ชื่อ Field ใน Request/Response ไม่ตรงกับ TypeScript
* ชื่อ Field ใน DDL ไม่ตรงกับ API
* Mapping กระจัดกระจาย ทำให้ bug เยอะและบำรุงรักษายาก

มาตรฐานนี้มุ่งให้:

* ทุกทีมใช้ชื่อเดียวกันใน API และ TypeScript
* Database คงรูปแบบ SQL ที่เหมาะสม
* มีจุดแปลงชื่อเพียงจุดเดียว (Mapper/Adapter)

---

## 1) ขอบเขต (Scope)

ใช้กับทุกส่วนดังนี้:

* OpenAPI 3.0 Spec (YAML/JSON)
* REST API (Request/Response)
* TypeScript Types/Interfaces
* Database Schema (DDL) ทั้ง MSSQL และ PostgreSQL
* Integration ระหว่าง Web App ↔ ERP ↔ Service

---

## 2) หลักการสำคัญ (Core Principles)

### 2.1 Single Source of Truth

* **OpenAPI Spec เป็นเอกสารจริง** ของ Request/Response
* TypeScript types ต้องตรงกับ OpenAPI 1:1
* Database schema เป็น "ชั้นเก็บข้อมูล" ไม่ใช่รูปแบบข้อมูลที่ส่งออก

### 2.2 Naming Convention แยกตามชั้น

| Layer                           | Convention                    | ตัวอย่าง                               |
| ------------------------------- | ----------------------------- | -------------------------------------- |
| OpenAPI + JSON Request/Response | **camelCase**                 | `posTaxId`, `invoiceDate`             |
| TypeScript Types                | **camelCase**                 | `posTaxId: string`                    |
| React Components                | **PascalCase**                | `InvoiceDashboard`, `StoreDialog`     |
| Hooks / Services / Functions    | **camelCase**                 | `useAuth`, `invoiceService`           |
| Database (MSSQL/PostgreSQL)     | **snake_case**                | `pos_tax_id`, `invoice_date`          |
| REST Endpoints                  | **kebab-case (plural)**       | `/api/invoice-requests`              |
| Env Variables                   | **UPPER_SNAKE_CASE**          | `VITE_USE_API`, `DB_CONNECTION_STRING` |
| Mapping Layer                   | แปลง `snake_case ↔ camelCase` | Adapter/Repository เท่านั้น           |

---

## 3) Naming Rules (API / JSON / TypeScript / React)

### 3.1 Field Names (camelCase)

ใช้ lowerCamelCase เสมอ:

* ✅ `posTaxId`
* ✅ `storeName`
* ✅ `branchNumber`
* ✅ `createdAt`
* ❌ `pos_tax_id`
* ❌ `StoreName`
* ❌ `store-name`

### 3.2 Boolean Fields

ต้องขึ้นต้นด้วย `is/has/can/should`

* ✅ `isActive`
* ✅ `hasVat`
* ✅ `canEdit`
* ❌ `activeFlag`
* ❌ `active`

### 3.3 Date/Time Fields

ใช้ suffix มาตรฐาน:

* `...At` สำหรับ timestamp
  * ✅ `createdAt`, `updatedAt`, `approvedAt`
* `...Date` สำหรับ date-only
  * ✅ `startDate`, `endDate`

รูปแบบเวลา:

* ต้องเป็น **ISO-8601** เสมอ
  * เช่น `2026-01-17T10:30:00+07:00`

### 3.4 ID Fields

* ใช้ `id` เป็น Primary Identifier
* FK ใช้ `<entity>Id`
  * ✅ `storeId`
  * ✅ `buyerId`
  * ❌ `store_id` (ใน JSON ห้ามใช้)
* ถ้าเป็น UUID ให้เป็น string ใน JSON/TS

### 3.5 Enum Fields

* ใช้ string enum ที่อ่านง่าย
* ค่าคงที่แนะนำเป็น `snake_case` หรือ `UPPER_SNAKE` แต่ต้อง "กำหนดชัดเจน"

  ตัวอย่าง:
* `status`: `"pending" | "approved" | "issued" | "rejected"`

### 3.6 React Components / Hooks / Context / Services

**Components**

* ใช้ **PascalCase** เสมอ
  * ✅ `InvoiceDashboard`, `StoreDialog`, `ItemEditDialog`
  * ❌ `invoice_dashboard`, `store-dialog`
* ชื่อไฟล์ component หลักใช้ชื่อเดียวกับ component
  * ✅ `InvoiceDashboard.tsx` ภายใน export `InvoiceDashboard`

**Hooks**

* Prefix `use` + PascalCase
  * ✅ `useAuth`, `useMobile`, `useToast`

**Context**

* `<Name>Context` สำหรับ React Context
  * ✅ `AuthContext`, `LanguageContext`

**Services (Business Logic)**

* ชื่อ class ใช้ PascalCase + `Service` เช่น `InvoiceService`, `BuyerService`
* ตัว instance ใช้ camelCase เช่น `invoiceService`, `buyerService`
* ชื่อไฟล์ service ใช้รูปแบบ:
  * `<domain>.service.ts` เช่น `invoice.service.ts`, `admin.service.ts`

**Feature Barrels (src/features)**

* ใช้ `index.ts` เป็น entry point ต่อ feature
  * เช่น `src/features/admin/index.ts` export `AdminPage`, services และ component ที่เกี่ยวข้อง

---

## 4) Database Naming Rules (MSSQL/PostgreSQL)

### 4.1 Table Names

ใช้ **snake_case พหูพจน์**

* ✅ `pos_stores`
* ✅ `invoice_requests`
* ✅ `buyer_profiles`

### 4.2 Column Names

ใช้ snake_case เสมอ

* ✅ `pos_tax_id`
* ✅ `store_name`
* ✅ `created_at`

### 4.3 Primary Key / Foreign Key

* PK: `id`
* FK: `<ref_table_singular>_id`
  * `pos_store_id`
  * `buyer_id`

### 4.4 Timestamp Columns

แนะนำมีมาตรฐานอย่างน้อย:

* `created_at`
* `updated_at`

---

## 5) REST API Endpoint Naming

### 5.1 Base Path

ทุก endpoint ต้องอยู่ใต้ prefix เดียว:

* `/api/...`

ห้ามมี endpoint ที่บางครั้งมี `/rest` บางครั้งไม่มี

### 5.2 Resource Naming

ใช้คำนามพหูพจน์ + kebab-case:

* ✅ `/api/pos-stores`
* ✅ `/api/invoice-requests`
* ❌ `/api/getInvoiceRequests`
* ❌ `/api/posStores`

### 5.3 Standard CRUD

| Operation | Method | Path                  |
| --------- | ------ | --------------------- |
| List      | GET    | `/api/resources`      |
| Get by id | GET    | `/api/resources/{id}` |
| Create    | POST   | `/api/resources`      |
| Update    | PATCH  | `/api/resources/{id}` |
| Delete    | DELETE | `/api/resources/{id}` |

---

## 6) Query Parameters Standard

Query param ต้องเป็น camelCase เหมือน JSON:

* ✅ `?status=approved&startDate=2026-01-01&endDate=2026-01-31&page=1&limit=20`
* ❌ `?start_date=...`

Pagination:

* `page` เริ่มที่ 1
* `limit` ค่า default = 20
* response ควรมี `total`

### 6.1 Timezone / DateTime Policy (Web/Mobile Friendly)

* ทุก datetime field (เช่น `createdAt`, `updatedAt`) ใน JSON:
  * ต้องเป็น ISO-8601 เสมอ
  * แนะนำใช้ **UTC** เป็นค่าเก็บ (เช่น `2026-01-17T03:30:00Z`)
* ถ้า API ต้องการส่งเวลาตามเขตเวลาไทย (Asia/Bangkok):
  * ต้องใส่ offset ให้ชัดเจน เช่น `2026-01-17T10:30:00+07:00`
* Client (Web/Mobile):
  * ต้องถือว่าเวลาใน JSON เป็น **absolute time** และแปลง timezone/format ที่ layer UI เอง

---

## 7) Response Structure Standard (บังคับใช้)

### 7.1 List Response (มาตรฐานกลาง)

ทุก endpoint ที่ “คืนหลายรายการ” ต้องใช้โครงสร้างนี้:

```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  },
  "filters": {
    "status": null,
    "startDate": null,
    "endDate": null
  }
}
```

หมายเหตุ:

* field ใน `filters` เป็น **camelCase** ทั้งหมด
* client (Web/Mobile) สามารถ reuse logic pagination ได้ทุก endpoint

### 7.2 Single Item Response

ทุก endpoint ที่ “คืนข้อมูลเดี่ยว” ต้องใช้โครง:

```json
{
  "data": { }
}
```

หากมี metadata เพิ่ม เช่น warnings หรือ flags อื่น ๆ ให้เติม field ใหม่ **ข้างนอก** `data`:

```json
{
  "data": { },
  "warnings": [ "..." ]
}
```

### 7.3 Error Response (มาตรฐานเดียว – Based on RFC7807)

ทุก error ของ REST API ต้องใช้ format เดียวกัน:

```json
{
  "type": "https://example.com/errors/invalid-parameter",
  "title": "Invalid parameter",
  "status": 400,
  "detail": "startDate must be <= endDate",
  "instance": "/api/invoice-requests",
  "errors": {
    "startDate": ["must be before or equal to endDate"]
  }
}
```

ข้อกำหนด:

* `type`: URL แบบ stable สำหรับหมวด error นั้น ๆ (ใช้ซ้ำได้หลายครั้ง)
* `title`: ข้อความสั้น ๆ ภาษาอังกฤษ (dev friendly)
* `detail`: ข้อความอธิบายละเอียด (อาจเป็นไทย/อังกฤษตาม UX)
* `instance`: path ที่เกิด error (เช่น `/api/invoice-requests`)
* `errors`: (optional) object ราย field → array ของข้อความ error (ใช้สำหรับ form validation)

---

## 8) Mapping Rule (snake_case ↔ camelCase)

### 8.1 หลักการ

* ห้ามให้ API ส่ง snake_case ออกไป
* ห้ามให้ UI/TS ใช้ชื่อ DB
* แปลงชื่อเฉพาะใน "ชั้นเดียว" เช่น:
  * Repository
  * Adapter
  * DTO Mapper

### 8.2 ตัวอย่าง Mapping

| DB Column    | API Field   |
| ------------ | ----------- |
| `pos_tax_id` | `posTaxId`  |
| `store_name` | `storeName` |
| `created_at` | `createdAt` |
| `is_active`  | `isActive`  |

---

## 9) TypeScript / React Standard

### 9.1 Types ต้องตรงกับ OpenAPI

ตัวอย่าง:

```ts
export interface PosStore {
  id: string;
  posTaxId: string;
  storeName: string;
  branchNumber: string;
  isActive: boolean;
  createdAt: string;
}
```

### 9.2 ห้ามใช้ any ในส่วน model หลัก

* ต้องมี type ครบ
* field optional ใช้ `?`

### 9.3 File Naming (Frontend)

* **Pages (React Router)**: `PascalCase.tsx`
  * `Admin.tsx`, `Auth.tsx`, `Index.tsx`, `InvoicePreview.tsx`
* **Components (UI/Feature)**: `PascalCase.tsx`
  * `StoreDialog.tsx`, `InvoiceDashboard.tsx`, `InvoiceReportCard.tsx`
* **Services**: `<domain>.service.ts`
  * `invoice.service.ts`, `buyer.service.ts`, `admin.service.ts`
* **Adapters/Repositories**: `<name>-adapter.ts`
  * `supabase-adapter.ts`, `api-adapter.ts`, `auth-adapter.ts`
* **Library/Utils**: ชื่อสั้นที่สื่อความหมาย (มักเป็น `kebab-case`)
  * `api-config.ts`, `invoice-helpers.ts`, `export-utils.ts`, `qr-utils.ts`

### 9.4 Env Variables

* ใช้ **UPPER_SNAKE_CASE** เสมอ
  * Frontend (Vite): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_USE_API`, `VITE_API_BASE_URL`
  * Backend: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, ฯลฯ

---

## 10) Versioning Policy

### 10.1 REST API Versioning

* เมื่อมี **breaking change** (เปลี่ยนชื่อ field, เปลี่ยนความหมาย field, เปลี่ยนโครง response):
  * ต้องเพิ่ม prefix ชัดเจน เช่น `/api/v2/invoice-requests`
  * `/api/v1/...` ยังต้องใช้งานได้ชั่วคราวจนกว่าจะประกาศ sunset
* Minor change ที่ไม่ breaking (เพิ่ม field ใหม่ที่ optional) ไม่จำเป็นต้องเพิ่ม `/v2`

### 10.2 Client (Web/Mobile) Configuration

* Frontend/Mobile ควรกำหนด API base URL ที่รวม version ไว้ที่เดียว เช่น:
  * `VITE_API_BASE_URL=https://api.example.com/api/v1`
* เมื่อ upgrade เป็น `/api/v2` ให้เปลี่ยน config ตรงนี้จุดเดียว

---

## 11) Checklist ก่อน Merge (ทีมใช้ตรวจ)

- [ ] OpenAPI updated (request/response ตรง)
- [ ] JSON field เป็น camelCase ทั้งหมด
- [ ] DB schema เป็น snake_case ทั้งหมด
- [ ] TS types ตรงกับ OpenAPI
- [ ] มี mapping layer จุดเดียว
- [ ] มีตัวอย่าง curl/postman สำหรับ endpoint ใหม่
- [ ] Error format เป็นมาตรฐานเดียวกัน

---

## 12) ตัวอย่างมาตรฐานจริง (pos_stores)

### DB (MSSQL/PostgreSQL)

* table: `pos_stores`
* columns: `pos_tax_id`, `store_name`, `branch_number`, `is_active`

### API JSON

```json
{
  "id": "uuid",
  "posTaxId": "1234567890123",
  "storeName": "ร้านทดสอบ ABC",
  "branchNumber": "00000",
  "isActive": true
}
```

---

## 13) Implementation Status (ในโปรเจกต์นี้)

### ✅ Implemented

| Component / Layer | Status | Notes |
|-------------------|--------|-------|
| `src/adapters/types.ts` | ✅ | ใช้ camelCase interfaces สำหรับ DTO ทั้งหมด |
| `src/adapters/supabase-adapter.ts` | ✅ | Mapping `snake_case ↔ camelCase` สำหรับ Supabase |
| `src/adapters/api-adapter.ts` | ✅ | เรียก REST API (MSSQL) ด้วย camelCase JSON |
| `src/lib/api-config.ts` | ✅ | เลือก adapter จาก `VITE_USE_API` (`SupabaseAdapter`/`APIAdapter`) |
| `src/services/*.service.ts` | ✅ | ชื่อไฟล์ `<domain>.service.ts`, class PascalCase, instance camelCase |
| `src/components/StoreDialog.tsx` | ✅ | ใช้ `PosStoreData` (camelCase) |
| `src/components/ItemEditDialog.tsx` | ✅ | ใช้ `InvoiceItemData` (camelCase) |
| `src/components/SummaryEditDialog.tsx` | ✅ | ใช้ `InvoiceSummaryData` (camelCase) |
| `src/components/InvoiceReportCard.tsx` | ✅ | ใช้ interfaces camelCase |
| `docs/backend/src/routes/*.routes.js` | ✅ | REST endpoint ชื่อ kebab-case เช่น `/api/invoice-requests` |
| `supabase/functions/get-invoice-requests` | ✅ | รับ query params แบบ camelCase |
| `supabase/functions/get-pos-store-summary` | ✅ | รับ query params แบบ camelCase |

### Database Layer

* Tables ใช้ `snake_case` ✅ (เช่น `invoice_requests`, `buyer_profiles`, `pos_stores`)
* Column names เป็น `snake_case` ตามมาตรฐานนี้
* Mapping ทั้งหมดถูกจัดการใน Adapter/Repository layer เท่านั้น

---

## 14) หมายเหตุท้ายเอกสาร

เอกสารนี้เป็น "มาตรฐานขั้นต่ำที่บังคับใช้ได้จริง" สำหรับโปรเจกต์นี้  
ทีมสามารถต่อยอดเพิ่มหัวข้อ:

* Security (JWT/Refresh token)
* Audit log
* Data retention / PDPA
* Event naming สำหรับ n8n/webhook

---

## 15) Localization & Multi-language Support (TH/EN/ZH/LO/MY)

ระบบต้องรองรับอย่างน้อย 5 ภาษา:

* ภาษาไทย (`th`)
* ภาษาอังกฤษ (`en`)
* ภาษาจีน (`zh`)
* ภาษาลาว (`lo`)
* ภาษาพม่า (`my`)

### 15.1 Language Codes

* ใช้มาตรฐาน ISO 639-1 เป็นรหัสภาษา:
  * `th`, `en`, `zh`, `lo`, `my`
* ใน API:
  * แนะนำใช้ query param `lang=th|en|zh|lo|my` หรือ header `Accept-Language` เพื่อระบุภาษาที่ต้องการ
  * หากไม่ระบุ ให้ default เป็น `th`

### 15.2 การตั้งชื่อ field สำหรับข้อความหลายภาษา

หลักการ:

* ชื่อ field ฐาน (ไม่มี suffix) ใช้เป็น **คีย์กลาง** หรือค่าภาษา default
* ถ้าจำเป็นต้องเก็บหลายภาษาใน record เดียว ให้ใช้ suffix ตามรหัสภาษา:
  * เช่น `storeNameTh`, `storeNameEn`, `storeNameZh`, `storeNameLo`, `storeNameMy`

ตัวอย่าง:

```ts
interface StoreNameTranslations {
  storeNameTh: string;
  storeNameEn: string;
  storeNameZh?: string;
  storeNameLo?: string;
  storeNameMy?: string;
}
```

หรือใช้โครงแบบ nested object:

```ts
interface TranslatedText {
  th: string;
  en: string;
  zh?: string;
  lo?: string;
  my?: string;
}

interface Store {
  id: string;
  storeName: TranslatedText; // ค่าทั้ง 5 ภาษาใน object เดียว
}
```

### 15.3 Error / Message Localization

* `title` ใน RFC7807 แนะนำให้ใช้ภาษาอังกฤษ (dev-friendly, stable)
* `detail` สามารถเป็นภาษาตาม `lang` ที่ client ขอ:
  * ถ้า `lang=th` → `detail` เป็นภาษาไทย
  * ถ้า `lang=en` → `detail` เป็นภาษาอังกฤษ
* client (Web/Mobile) สามารถใช้ `detail` แสดงข้อความกับผู้ใช้โดยไม่ต้อง map error code เอง

### 15.4 UI / Content แนะนำ

* ฝั่ง Web/Mobile:
  * ใช้ key กลาง (เช่น `INVOICE_SUBMIT_SUCCESS`) + ไฟล์ข้อความแยกตามภาษา (`th.json`, `en.json`, `zh.json`, `lo.json`, `my.json`)
* ฝั่ง API:
  * ไม่ควร hardcode ข้อความ UI จำนวนมากใน response
  * เน้นให้ error/ข้อความสำคัญรองรับภาษาตาม `lang` เท่าที่จำเป็น

---

Version: **v1.2 (Project-wide Official Standard)***** End Patch
