# Lovable Project Standard Agreement v1.1 (LPSA v1.1)

> **วันที่มีผลบังคับใช้**: 18 มกราคม 2569  
> **ใช้อ้างอิง**: "ตรวจสอบตาม LPSA v1.1" หรือ "สร้าง Project ตาม Lovable Project Standard Agreement"

---

## 📋 สารบัญ

1. [Architecture Agreement](#1-architecture-agreement)
2. [Naming Standard Agreement](#2-naming-standard-agreement)
3. [Quality Assurance Agreement](#3-quality-assurance-agreement)
4. [Smoke Test Protocol](#4-smoke-test-protocol) *(NEW in v1.1)*
5. [Delivery Agreement](#5-delivery-agreement)

---

## 1. Architecture Agreement

### 1.1 Adapter Pattern (บังคับ)

ทุก Project ต้องมีโครงสร้าง Adapter ดังนี้:

```
src/adapters/
├── types.ts              # Interfaces (IDataAdapter, IAuthAdapter)
├── supabase-adapter.ts   # Development (Supabase/PostgreSQL)
├── api-adapter.ts        # Production (MSSQL via REST API)
└── auth-adapter.ts       # Authentication adapters
```

### 1.2 Interface First

กำหนด Interface ก่อนเขียน Implementation:

```typescript
// src/adapters/types.ts
export interface IDataAdapter {
  // CRUD operations
  createRecord(table: string, data: any): Promise<any>;
  getRecords(table: string, filters?: any): Promise<any[]>;
  getRecordById(table: string, id: string): Promise<any>;
  updateRecord(table: string, id: string, data: any): Promise<any>;
  deleteRecord(table: string, id: string): Promise<void>;
  
  // Domain-specific operations
  // ... เพิ่มตาม business requirements
}

export interface IAuthAdapter {
  login(email: string, password: string): Promise<AuthResult>;
  logout(): Promise<void>;
  getCurrentUser(): Promise<User | null>;
  // ... เพิ่มตาม requirements
}
```

### 1.3 Dual Adapter Implementation

| Adapter | ใช้เมื่อ | Database |
|---------|---------|----------|
| `SupabaseAdapter` | Development, Testing | PostgreSQL (Supabase) |
| `APIAdapter` | Production | MSSQL (via REST API) |

### 1.4 Switch Mechanism

ใช้ Environment Variable สำหรับ toggle:

```typescript
// src/lib/api-config.ts
const USE_API = import.meta.env.VITE_USE_API === 'true';

export const dataAdapter: IDataAdapter = USE_API
  ? new APIAdapter(API_BASE_URL)
  : new SupabaseAdapter();
```

| Variable | Value | ผลลัพธ์ |
|----------|-------|--------|
| `VITE_USE_API=false` | Default | ใช้ Supabase |
| `VITE_USE_API=true` | Production | ใช้ MSSQL API |

---

## 2. Naming Standard Agreement

### 2.1 อ้างอิงเอกสาร

ดูรายละเอียดที่ [`docs/NAMING-STANDARD.md`](./NAMING-STANDARD.md)

### 2.2 สรุปหลักการ

| Layer | Convention | ตัวอย่าง |
|-------|------------|---------|
| API/JSON/TypeScript | `camelCase` | `invoiceDate`, `posTaxId` |
| Database (MSSQL/PostgreSQL) | `snake_case` | `invoice_date`, `pos_tax_id` |
| REST Endpoints | `kebab-case` | `/api/invoice-requests` |

### 2.3 Mapping Rules

- **Mapping ใน Adapter เท่านั้น**: ห้าม mapping กระจายใน Components หรือ Services
- **Boolean Fields**: ขึ้นต้นด้วย `is`, `has`, `can`, `should`
- **Timestamp Fields**: ลงท้ายด้วย `At` (createdAt, updatedAt)
- **Date Fields**: ลงท้ายด้วย `Date` (invoiceDate, birthDate)
- **ID Fields**: Primary = `id`, Foreign = `<entity>Id`

### 2.4 ตัวอย่าง Mapping ใน Adapter

```typescript
// ใน SupabaseAdapter หรือ APIAdapter
private mapFromDb(record: any): any {
  return {
    id: record.id,
    invoiceDate: record.invoice_date,      // snake_case → camelCase
    posTaxId: record.pos_tax_id,
    createdAt: record.created_at,
    isActive: record.is_active
  };
}

private mapToDb(data: any): any {
  return {
    invoice_date: data.invoiceDate,        // camelCase → snake_case
    pos_tax_id: data.posTaxId,
    is_active: data.isActive
  };
}
```

---

## 3. Quality Assurance Agreement

### 3.1 อ้างอิงเอกสาร

ดูรายละเอียดที่ [`docs/QA-PROTOCOL.md`](./QA-PROTOCOL.md)

### 3.2 สรุป 3 ระดับการตรวจสอบ

| Level | ชื่อ | การตรวจสอบ | Tools |
|-------|------|-----------|-------|
| 1 | Code Verification | TypeScript compile, Naming Standard | IDE, ESLint |
| 2 | Runtime Verification | Console Logs, Network Requests | `lov-read-console-logs`, `lov-read-network-requests` |
| 3 | Data Verification | Database Query, Data Mapping | `supabase--read-query` |

### 3.3 คำศัพท์มาตรฐาน

| สถานะ | ความหมาย | ผ่าน Level |
|-------|----------|-----------|
| **"Code เขียนเสร็จ"** | รอตรวจ Runtime | Level 1 |
| **"พร้อมให้ทดสอบ"** | พร้อมส่งมอบ User test | Level 1+2 |
| **"ส่งมอบได้"** | ครบทุกระดับ | Level 1+2+3 |

---

## 4. Smoke Test Protocol *(NEW in v1.1)*

### 4.1 วัตถุประสงค์

Smoke Test เป็นการตรวจสอบเบื้องต้นว่า Critical Pages และ Core Features ทำงานได้ก่อนส่งมอบ

### 4.2 Level 2.5 - Integration Verification

| รายการ | เครื่องมือ | เกณฑ์ผ่าน |
|--------|-----------|----------|
| Screenshot Critical Pages | `project_debug--sandbox-screenshot` | ทุกหน้าแสดงผลถูกต้อง |
| Visual Elements | Manual Check | UI Components ครบ |
| Navigation Flow | Manual Test | ไปมาระหว่างหน้าได้ |

### 4.3 Critical Pages (ปรับตาม Project)

```typescript
const CRITICAL_PAGES = [
  '/',                    // Homepage
  '/login',               // User Login
  '/admin',               // Admin Dashboard
  // เพิ่มตาม Project
];
```

### 4.4 Smoke Test Checklist

```markdown
## Pre-Delivery Smoke Test

### Level 2.5 - Integration Verification
- [ ] Screenshot "/" - Homepage แสดงผลถูกต้อง
- [ ] Screenshot "/login" - Form ครบ
- [ ] Screenshot "/admin" - Dashboard แสดงผล
- [ ] Navigation ระหว่างหน้าทำงานได้
- [ ] No visual errors (broken images, missing fonts)
```

### 4.5 QA Status Update (v1.1)

| สถานะ | ความหมาย | ผ่าน Level |
|-------|----------|-----------|
| **"Code เขียนเสร็จ"** | รอตรวจ Runtime | Level 1 |
| **"พร้อมให้ทดสอบ"** | Runtime OK | Level 1+2 |
| **"Visual Verified"** | *(NEW)* Smoke Test ผ่าน | Level 1+2+2.5 |
| **"ส่งมอบได้"** | ครบทุกระดับ | Level 1+2+2.5+3 |

---

## 5. Delivery Agreement

### 5.1 Checklist ก่อนส่งมอบ

#### Architecture Compliance
- [ ] มี `src/adapters/` folder พร้อม files ครบ
- [ ] `IDataAdapter` interface มี methods ครบตาม requirements
- [ ] `SupabaseAdapter` implement ครบทุก method
- [ ] `APIAdapter` implement ครบทุก method (อาจเป็น stub)
- [ ] `VITE_USE_API` switch ทำงานได้

#### v1.1 New Methods
- [ ] `createInvoiceItem(invoiceId, item)` - สร้าง Invoice Item ใหม่
- [ ] `createInvoiceSummary(invoiceId, summary)` - สร้าง Invoice Summary ใหม่

#### Naming Standard Compliance
- [ ] API response ใช้ `camelCase` ทั้งหมด
- [ ] Database columns ใช้ `snake_case`
- [ ] Mapping อยู่ใน Adapter layer เท่านั้น
- [ ] Boolean fields ขึ้นต้น `is/has/can/should`
- [ ] Timestamp fields ลงท้าย `At`

#### Quality Assurance
- [ ] ผ่าน Level 1: ไม่มี TypeScript errors
- [ ] ผ่าน Level 2: ไม่มี Runtime errors, API calls สำเร็จ
- [ ] ผ่าน Level 2.5: Smoke Test - Screenshot ทุก Critical Pages *(NEW)*
- [ ] ผ่าน Level 3: Data ถูกต้อง, Mapping ไม่ผิดพลาด

#### Production Readiness
- [ ] ทดสอบ `VITE_USE_API=true` compile ได้
- [ ] `APIAdapter` มี method signatures ตรงกับ `SupabaseAdapter`
- [ ] Error handling ครบทุก method

### 5.2 การ Switch ไป Production (MSSQL)

```bash
# 1. อัพเดต .env
VITE_USE_API=true
VITE_API_BASE_URL=https://your-api-server.com

# 2. Build และ Deploy
npm run build

# 3. ทดสอบ API connections
# APIAdapter จะถูกใช้แทน SupabaseAdapter โดยอัตโนมัติ
```

---

## 📌 วิธีอ้างอิง

เมื่อเริ่ม Project ใหม่หรือตรวจสอบ Project เดิม:

```
"ตรวจสอบตาม LPSA v1.1"
```

หรือ

```
"สร้าง Project นี้ตาม Lovable Project Standard Agreement"
```

---

## 📝 Changelog

| Version | วันที่ | การเปลี่ยนแปลง |
|---------|--------|---------------|
| 1.1 | 2026-01-18 | เพิ่ม Smoke Test Protocol, createInvoiceItem, createInvoiceSummary |
| 1.0 | 2026-01-18 | Initial release |
