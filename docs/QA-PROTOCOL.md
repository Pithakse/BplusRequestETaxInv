# Quality Assurance Protocol – Bplus e‑Tax Invoice Request

> **Version**: 1.2  
> **สอดคล้องกับ**: Naming Standard v1.2, API Spec (OpenAPI), RFC7807 Error Format

---

## 📋 สารบัญ

1. [Overview](#overview)
2. [Level 1: Code Verification](#level-1-code-verification)
3. [Level 2: Runtime Verification](#level-2-runtime-verification)
4. [Level 2.5: Integration & UX Verification](#level-25-integration--ux-verification)
5. [Level 3: Data & Contract Verification](#level-3-data--contract-verification)
6. [Pre‑Delivery Checklist (ก่อนส่งมอบ)](#pre-delivery-checklist-ก่อนส่งมอบ)
7. [คำศัพท์มาตรฐาน](#คำศัพท์มาตรฐาน)
8. [Checklist ตามประเภทการเปลี่ยนแปลง](#checklist-ตามประเภทการเปลี่ยนแปลง)
9. [🧪 Automated / Semi‑Automated Tests](#-automated--semi-automated-tests)

---

## Overview

### หลักการ

- ต้อง **ตรวจให้จบตาม Protocol นี้** ก่อนใช้คำว่า “ส่งมอบได้”  
- ผู้ใช้ปลายทาง (Store Manager / System Owner / ผู้ขอใบกำกับภาษี) เน้นทดสอบ **User Experience** เป็นหลัก  
- ฝั่ง Dev/QA ต้องรับผิดชอบ:
  - โค้ดตรงตาม **Naming Standard v1.2**
  - API/Edge Functions ตรงตาม **OpenAPI (`docs/api-spec.yaml`)**
  - Error ใช้รูปแบบ **RFC7807** ทั้งฝั่ง REST API และ Edge Functions

### ระดับการตรวจสอบ

```
┌─────────────────────────────────────────────────────────┐
│  Level 3: Data & Contract Verification                  │
│  ├─ Database (Supabase + MSSQL)                         │
│  ├─ Data mapping (snake_case → camelCase)               │
│  ├─ RFC7807 errors / Response envelope                  │
│  └─ Edge cases (null, empty arrays, roles)              │
├─────────────────────────────────────────────────────────┤
│  Level 2.5: Integration & UX Verification               │
│  ├─ Critical screens (QR → Invoice flow, Admin, Auth)   │
│  ├─ Multi‑language (TH/EN/ZH/LO/MY fallback)            │
│  └─ Address cascade + validation                        │
├─────────────────────────────────────────────────────────┤
│  Level 2: Runtime Verification                          │
│  ├─ Console – ไม่มี runtime errors                      │
│  ├─ Network – 2xx responses, ไม่มี CORS ผิดปกติ        │
│  └─ Loading/empty states แสดงถูกต้อง                   │
├─────────────────────────────────────────────────────────┤
│  Level 1: Code Verification                             │
│  ├─ TypeScript/Build ผ่าน                               │
│  ├─ ESLint ไม่มี errors                                 │
│  └─ Naming Standard v1.2                                │
└─────────────────────────────────────────────────────────┘
```

---

## Level 1: Code Verification

### เมื่อไหร่ต้องทำ
- ทุกครั้งที่มีการแก้ไขโค้ด (frontend หรือ backend)

### สิ่งที่ต้องตรวจ

| รายการ | เกณฑ์ผ่าน |
|--------|-----------|
| TypeScript Compile | `npm run build` ผ่าน ไม่มี type errors |
| ESLint | ไม่มี errors (warnings อนุญาต) |
| Naming Standard | ตรงตาม `docs/NAMING-STANDARD.md` (v1.2) |
| Import/Export | ไม่มี import หาย, ไม่มี circular dependency สำคัญ |

### วิธีตรวจสอบ (Frontend)

```bash
# ที่ root ของโปรเจกต์
npm run build   # ต้องผ่าน
```

- ตรวจโค้ดให้ใช้:
  - API/JSON/TypeScript fields → `camelCase`
  - Database (Supabase/MSSQL) → `snake_case`
  - Mapping อยู่ใน `adapters` เท่านั้น (`supabase-adapter.ts`, `api-adapter.ts`)

### วิธีตรวจสอบ (Backend API/MSSQL – ถ้าใช้โหมด API)

```bash
cd docs/backend
npm run dev      # ต้อง start ได้โดยไม่มี error
```

### ผลลัพธ์

เมื่อผ่าน Level 1 → ใช้คำว่า **"Code เขียนเสร็จ"**

---

## Level 2: Runtime Verification

### เมื่อไหร่ต้องทำ
- ก่อนใช้คำว่า **"พร้อมให้ทดสอบ"**
- ทุกครั้งที่มีการเปลี่ยนแปลง UI หรือ business logic

### สิ่งที่ต้องตรวจ (ใช้ Browser DevTools)

| รายการ | วิธีตรวจ | เกณฑ์ผ่าน |
|--------|----------|-----------|
| Console Logs | DevTools → Console | ไม่มี error แดงระหว่าง flow หลัก |
| Network Requests | DevTools → Network | REST API + Edge Functions ตอบ 2xx, ไม่มี CORS error |
| Loading/Empty State | ทดสอบกรณีไม่มีข้อมูล / กำลังโหลด | UI แสดง skeleton/ข้อความที่เหมาะสม ไม่ขึ้น error |

### Flow ที่ต้องเทสขั้นต่ำ

- โหมด Supabase (`VITE_USE_API` ไม่ตั้งหรือไม่เป็น `'true'`):
  - เปิดหน้า `/` และ flow ขอใบกำกับภาษีผ่าน QR/หน้าแบบฟอร์ม
  - เรียก Edge Functions ผ่าน UI แล้วดู Network/Console
- โหมด API/MSSQL (`VITE_USE_API=true`):
  - ทดสอบ login/signup ที่หน้า `/auth`
  - ใช้ Admin dashboard (`/admin`) ดูข้อมูลร้านค้า/ใบกำกับ

### ผลลัพธ์

เมื่อผ่าน Level 1+2 → ใช้คำว่า **"พร้อมให้ทดสอบ"**

---

## Level 2.5: Integration & UX Verification

### เมื่อไหร่ต้องทำ
- ก่อนใช้คำว่า **"ส่งมอบได้"**
- เมื่อมีการเปลี่ยนแปลง flow สำคัญของผู้ใช้

### สิ่งที่ต้องตรวจ (เฉพาะโปรเจกต์นี้)

1. **Flow QR → คำขอใบกำกับภาษี (User ทั่วไป)**  
   - ทดสอบกรอกข้อมูลใน Step2 (Buyer Profile) ทั้ง **บุคคลธรรมดา** และ **นิติบุคคล**
   - ตรวจสอบ:
     - Cascading address (จังหวัด → อำเภอ → ตำบล → รหัสไปรษณีย์) ทำงานถูกต้อง
     - รหัสไปรษณีย์ auto‑fill ตามตำบล และสามารถแก้ไขได้
     - Validation: ต้องกรอก จังหวัด/อำเภอ/ตำบล/รหัสไปรษณีย์ เสมอ

2. **Multi‑language (TH/EN/ZH/LO/MY)**  
   - ใช้ `LanguageSwitcher` เปลี่ยนภาษาไล่ครบ 5 ภาษา  
   - ตรวจว่าข้อความหลักไม่พัง layout และกรณีไม่มีคำแปล fallback เป็น EN/TH

3. **Auth & Roles (Store Manager / System Owner)**  
   - โหมด API/MSSQL:
     - สมัครผู้ใช้ใหม่ → ดูว่า backend log ลิงก์ verify email
     - เปิดลิงก์ verify → สถานะ `emailVerified` เป็น true
     - System Owner:
       - อนุมัติ Store Manager + ผูก `posTaxId`
       - ตรวจว่า Store Manager เห็นเฉพาะข้อมูลของร้านตัวเอง
       - System Owner เห็นข้อมูลทุก store

4. **หน้า ApiDocs / เอกสารบน UI**  
   - เปิดหน้า ApiDocs แล้วตรวจ:
     - ตัวอย่าง cURL และ response ตรงกับ `docs/api-spec.yaml` และ `docs/API-INTEGRATION.md`
     - Error examples ใช้รูปแบบ RFC7807 (มี `type`, `title`, `status`, `detail`, `instance`, `errors`)

---

## Level 3: Data & Contract Verification

### เมื่อไหร่ต้องทำ

- เมื่อเปลี่ยน Database schema (Supabase หรือ MSSQL)
- เมื่อเปลี่ยน Data mapping ใน `adapters`
- เมื่อเพิ่ม/แก้ไข REST API หรือ Supabase Edge Functions

### สิ่งที่ต้องตรวจ

| รายการ | วิธีตรวจ | เกณฑ์ผ่าน |
|--------|----------|-----------|
| Database (Supabase) | ใช้ Supabase Studio หรือ SQL | ข้อมูลใบคำขอ/ผู้ซื้อ/ร้านค้าถูกต้อง |
| Database (MSSQL) | Query ผ่าน SSMS / Azure Data Studio | โครงสร้างตรง `docs/mssql-schema.sql` และ migrations |
| Data Mapping | เทียบ DB column ↔ JSON/TypeScript | mapping snake_case → camelCase ถูกต้อง |
| API Contract | เทียบกับ `docs/api-spec.yaml` | Field/ชื่อ endpoint/response envelope ตรง spec |
| RFC7807 | ยิง request ที่ error ทั้ง REST + Edge | โครงสร้าง Problem Details ถูกต้อง |

### ตัวอย่าง SQL ตรวจสอบ (Supabase)

```sql
-- ตรวจสอบคำขอใบกำกับล่าสุด
SELECT *
FROM invoice_requests
ORDER BY created_at DESC
LIMIT 5;

-- ตรวจสอบ join กับ buyer และ store
SELECT ir.id,
       ir.short_invoice_no,
       ir.invoice_date,
       bp.full_name,
       bp.company_name,
       ps.store_name,
       ps.branch_name
FROM invoice_requests ir
LEFT JOIN buyer_profiles bp ON ir.buyer_id = bp.id
LEFT JOIN pos_stores ps
  ON ir.pos_tax_id = ps.pos_tax_id
 AND ir.branch_no = ps.branch_number
ORDER BY ir.created_at DESC
LIMIT 5;
```

### Mapping Verification Checklist (ตัวอย่าง)

| Database Column | TypeScript/JSON Field | ถูกต้อง? |
|-----------------|-----------------------|----------|
| `invoice_date`  | `invoiceDate`         | ✓        |
| `pos_tax_id`    | `posTaxId`            | ✓        |
| `branch_no`     | `branchNo`            | ✓        |
| `created_at`    | `createdAt`           | ✓        |
| `updated_at`    | `updatedAt`           | ✓        |

### ผลลัพธ์

เมื่อผ่าน Level 1+2+2.5+3 → ใช้คำว่า **"ส่งมอบได้"**

---

## Pre‑Delivery Checklist (ก่อนส่งมอบ)

ต้องผ่านทุกข้อในรายการนี้ก่อนประกาศว่า **ส่งมอบได้**:

```markdown
## 🚀 Pre‑Delivery Checklist – Bplus e‑Tax Invoice v1.2

### 1) Code & Build
- [ ] `npm run build` ที่ root ผ่าน
- [ ] (ถ้าใช้ API Mode) `cd docs/backend && npm run dev` start ได้โดยไม่มี error
- [ ] ไม่มี ESLint errors สำคัญ
- [ ] โครงสร้างและชื่อ field ตรงตาม `docs/NAMING-STANDARD.md`

### 2) Runtime & UX
- [ ] เปิด flow QR/คำขอใบกำกับภาษีจนจบได้ โดยไม่มี error ใน Console
- [ ] หน้า `/auth` และ `/admin` โหลดได้ และใช้งานได้ปกติ
- [ ] Multi‑language: TH/EN/ZH/LO/MY สลับแล้ว UI ไม่พัง และข้อความหลักอ่านได้
- [ ] Cascading address (จังหวัด → อำเภอ → ตำบล → รหัสไปรษณีย์) ทำงานถูกต้อง และ validate บังคับกรอกเสมอ

### 3) Roles & Email Verification (API Mode)
- [ ] System Owner สามารถสมัคร + ยืนยันอีเมล (ตรวจจาก link verify) ได้
- [ ] System Owner สร้าง/อนุมัติ Store Manager ได้
- [ ] Store Manager เห็นเฉพาะข้อมูลร้านของตนเอง
- [ ] System Owner เห็นข้อมูลทุก store ได้

### 4) Data & Contract
- [ ] Supabase Edge Functions (`get-invoice-requests`, `get-pos-store-summary`, `dbd-lookup`, `rd-vat-lookup`) ตอบกลับตามตัวอย่างใน `ApiDocs` และ `API-INTEGRATION.md`
- [ ] REST API (ถ้าใช้) ตรงตาม `docs/api-spec.yaml` ทั้ง path/fields/response envelope
- [ ] Error ทั้ง REST API และ Edge Functions เป็นไปตาม RFC7807 (มี `type`, `title`, `status`, `detail`, `instance`, `errors?`)
- [ ] โครงสร้าง MSSQL ตรงกับ `docs/mssql-schema.sql` และ migrations (`docs/backend/src/migrations`)

**สถานะสุดท้าย**: ✅ ส่งมอบได้
```

---

## คำศัพท์มาตรฐาน

### สถานะงาน

| คำที่ต้องใช้ | ความหมาย | ผ่าน Level | User ต้องทำ |
|-------------|----------|-----------|------------|
| **"Code เขียนเสร็จ"** | เขียนโค้ดและ build ผ่านแล้ว | Level 1 | รอ QA/Runtime |
| **"พร้อมให้ทดสอบ"** | พร้อมให้ User/PO ทดสอบบน UI | Level 1+2 | ทดสอบ UX |
| **"ส่งมอบได้"** | ผ่านทุก Level + Pre‑Delivery Checklist | Level 1+2+2.5+3 | รับมอบ / UAT |

### คำที่ควรหลีกเลี่ยง

| ❌ ห้ามใช้ | ✓ ใช้แทน | เหตุผล |
|-----------|---------|--------|
| "เสร็จแล้ว" | ระบุว่า "Code เขียนเสร็จ" หรือ "พร้อมให้ทดสอบ" | ไม่ชัดว่าผ่าน Level ไหน |
| "ลองดูได้" | "พร้อมให้ทดสอบ" | ต้องผ่าน Runtime ก่อน |
| "น่าจะ OK" | ระบุ Level ที่ผ่านชัดเจน | ต้องอิงผลตรวจจริง |

---

## Checklist ตามประเภทการเปลี่ยนแปลง

### A) UI/UX Changes (ไม่ยุ่ง DB/API)

```markdown
## QA Checklist – UI/UX Changes

### Level 1
- [ ] TypeScript build ผ่าน
- [ ] Component/props ใช้ชื่อแบบ PascalCase / camelCase ตามมาตรฐาน

### Level 2
- [ ] Console ไม่มี error ระหว่างการใช้งานหน้าใหม่/ที่เปลี่ยน
- [ ] Network ไม่เกิด 4xx/5xx ผิดปกติ
- [ ] Responsive/มือถือใช้งานได้ (ถ้ามี requirement)

**สถานะ**: พร้อมให้ทดสอบ
```

### B) Database / API / Edge Functions Changes

```markdown
## QA Checklist – Database/API/Edge Functions

### Level 1
- [ ] TypeScript build ผ่าน
- [ ] Adapter methods ใช้ชื่อและ signature ตรงกับ `IDataAdapter`
- [ ] JSON fields เป็น camelCase ตาม Naming Standard v1.2

### Level 2
- [ ] Console ไม่มี runtime errors ระหว่างยิง API/Edge Functions
- [ ] Network – REST API/Edge Functions ตอบ 2xx เมื่อกรณี success

### Level 3
- [ ] ตรวจ DB (Supabase/MSSQL) ว่าบันทึก/อ่านข้อมูลถูกต้อง
- [ ] ตรวจ mapping snake_case → camelCase ครบทุก field สำคัญ
- [ ] ทดสอบ edge cases: ไม่มีข้อมูล, null, ค่าผิด validation
- [ ] Error เป็นรูปแบบ RFC7807

**สถานะ**: ส่งมอบได้ (เมื่อผ่านครบ)
```

### C) Full Feature (เช่น ฟีเจอร์ Role, Multi‑Language, Flow ใหม่)

```markdown
## QA Checklist – Full Feature

### Level 1
- [ ] TypeScript build ผ่าน
- [ ] โค้ดใหม่ตรงตาม Naming Standard v1.2
- [ ] Adapter pattern ถูกใช้ (ไม่เรียก DB ตรงจาก UI)

### Level 2
- [ ] Console/Network สะอาดในทุก flow ที่เกี่ยวข้อง
- [ ] Navigation ระหว่างหน้าต่าง ๆ ทำงานได้

### Level 2.5
- [ ] ทดสอบ flow จริงจากต้นจนจบ (เช่น QR → ขอใบกำกับ → Admin ส่งอีเมล)
- [ ] Multi‑language ทำงานถูกต้องในหน้า feature นี้

### Level 3
- [ ] CRUD/Data mapping/Edge cases ทดสอบครบ
- [ ] REST/Edge API ตรงตาม `docs/api-spec.yaml`

**สถานะสุดท้าย**: ส่งมอบได้
```

---

## 🧪 Automated / Semi‑Automated Tests

### Adapter Compliance Tests

ตรวจสอบว่า `SupabaseAdapter` และ `APIAdapter` มี methods ตรงกันตาม `IDataAdapter` interface

**วิธีรัน (ภายในโปรเจกต์นี้):**

- มีไฟล์ทดสอบโครงสร้าง adapter ที่ `src/adapters/__tests__/adapter-compliance.test.ts`  
- สามารถใช้ร่วมกับ test runner (เช่น Vitest/Jest) ได้ในอนาคต ถ้าต้องการเพิ่ม automated tests

---

## 📝 Changelog

| Version | วันที่ | การเปลี่ยนแปลง |
|---------|--------|-----------------|
| 1.2 | 2026-01-20 | ปรับ QA Protocol ให้ตรงกับโปรเจกต์ Bplus e‑Tax, เพิ่ม Pre‑Delivery Checklist, Integration & Data Contract Checks |
| 1.1 | 2026-01-18 | เพิ่ม Automated Tests section (adapter compliance) |
| 1.0 | 2026-01-18 | Initial release |
