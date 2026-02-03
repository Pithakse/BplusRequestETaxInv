# LPSA v1.1 Template Package
## Lovable Project Standard Agreement

> มาตรฐานสำหรับ Lovable Projects ที่ต้องการ Dual Adapter Architecture + 4-Level QA Protocol

---

## 📦 สิ่งที่รวมอยู่ใน Template

```
lpsa-template/
├── README.md                           # คู่มือนี้
├── docs/
│   ├── PROJECT-STANDARD-AGREEMENT.md   # เอกสารหลัก LPSA v1.1
│   ├── NAMING-STANDARD.md              # มาตรฐานการตั้งชื่อ
│   └── QA-PROTOCOL.md                  # โปรโตคอลการตรวจสอบ 4 ระดับ
└── templates/                          # Template files (.txt)
    ├── types.ts.txt                    # Interfaces (IDataAdapter, IAuthAdapter)
    ├── supabase-adapter.ts.txt         # Template สำหรับ Supabase
    ├── api-adapter.ts.txt              # Template สำหรับ REST API
    ├── smoke-test.ts.txt               # Smoke Test Module (NEW in v1.1)
    └── tests/
        ├── index.ts.txt                # Export test utilities
        ├── adapter-compliance.test.ts.txt  # Automated compliance tests
        ├── run-tests.ts.txt            # Test runner
        └── smoke-test-index.ts.txt     # Smoke test exports (NEW in v1.1)
```

**หมายเหตุ:** Template files ใช้นามสกุล `.txt` เพื่อไม่ให้ถูก compile

---

## 🆕 What's New in v1.1

### 1. Level 2.5: Integration Verification
- **บังคับ** Screenshot ทุก Critical Pages ก่อนบอกว่า "ส่งมอบได้"
- ป้องกันปัญหา "บอกว่าเสร็จแต่หน้าเว็บพัง"

### 2. Pre-Delivery Checklist v1.1
- Checklist ครบถ้วนสำหรับทุก Level
- รวม Edge Function verification

### 3. Smoke Test Module
- `smoke-test.ts.txt` - กำหนด Critical Pages, Page Checks
- ใช้เป็นแนวทางสำหรับ Lovable AI ในการตรวจสอบ

### 4. Edge Function Verification
- ตรวจสอบ HTTP Status, Response Format
- ตรวจสอบ camelCase naming

---

## 🚀 Quick Start

### วิธีที่ 1: Copy Files

```bash
# 1. Copy docs
cp -r lpsa-template/docs/* your-project/docs/

# 2. Copy templates และ rename
mkdir -p your-project/src/adapters/__tests__
cp lpsa-template/templates/types.ts.txt your-project/src/adapters/types.ts
cp lpsa-template/templates/supabase-adapter.ts.txt your-project/src/adapters/supabase-adapter.ts
cp lpsa-template/templates/api-adapter.ts.txt your-project/src/adapters/api-adapter.ts
cp lpsa-template/templates/smoke-test.ts.txt your-project/src/tests/smoke-test.ts
cp lpsa-template/templates/tests/*.txt your-project/src/adapters/__tests__/

# 3. Remove .txt extension
cd your-project/src/adapters/__tests__
for f in *.txt; do mv "$f" "${f%.txt}"; done

# 4. Customize files ตาม Business Logic ของคุณ
```

### วิธีที่ 2: บอก Lovable AI

เมื่อ Copy files เสร็จแล้ว ใช้คำสั่ง:

```
สร้าง Project ตาม LPSA v1.1 Template
```

---

## 📋 Checklist หลังติดตั้ง

- [ ] Copy `docs/` folder
- [ ] Copy `src/adapters/` folder
- [ ] Copy `src/tests/` folder (NEW in v1.1)
- [ ] Rename `.txt` files
- [ ] ปรับ `types.ts` ตาม Business Logic
- [ ] ปรับ `smoke-test.ts` ตาม Critical Pages ของ Project
- [ ] Implement methods ใน `supabase-adapter.ts`
- [ ] Implement methods ใน `api-adapter.ts`
- [ ] รัน Adapter Compliance Tests

---

## 🎯 Core Principles

### 1. Adapter Pattern Architecture

```
┌─────────────────┐     ┌──────────────────┐
│   Components    │────▶│   IDataAdapter   │ (Interface)
└─────────────────┘     └──────────────────┘
                              │
              ┌───────────────┴───────────────┐
              ▼                               ▼
    ┌──────────────────┐           ┌──────────────────┐
    │ SupabaseAdapter  │           │    APIAdapter    │
    │  (Development)   │           │   (Production)   │
    └──────────────────┘           └──────────────────┘
```

### 2. Naming Convention

| Layer | Convention | Example |
|-------|------------|---------|
| Database | snake_case | `pos_tax_id`, `created_at` |
| API/JSON | camelCase | `posTaxId`, `createdAt` |
| TypeScript | camelCase | `posTaxId: string` |
| REST Endpoints | kebab-case | `/api/pos-stores` |

### 3. QA Protocol (4 Levels) - NEW in v1.1

| Level | ตรวจอะไร | ผ่านแล้วบอกว่า |
|-------|----------|---------------|
| 1 | TypeScript compile, ESLint | "Code เขียนเสร็จ" |
| 2 | Console logs, Network clean | "พร้อมให้ทดสอบ" |
| 2.5 | Screenshot Critical Pages | "Visual Verified" |
| 3 | Database queries, Edge Functions | "ส่งมอบได้" |

---

## 💬 AI Commands

| คำสั่ง | ใช้เมื่อ |
|--------|---------|
| `สร้าง Project ตาม LPSA v1.1` | เริ่ม Project ใหม่ |
| `ตรวจสอบตาม LPSA v1.1` | QA check ครบ 4 ระดับ |
| `ตรวจสอบ Level 2.5` | Screenshot Critical Pages |
| `รัน Adapter Compliance Tests` | ตรวจสอบ adapters match interface |
| `ทดสอบ Edge Functions` | ตรวจสอบ Edge Functions ทั้งหมด |
| `Switch ไป Production` | เปลี่ยนเป็น API Adapter |
| `ตรวจสอบ Naming Standard` | ตรวจ camelCase/snake_case |

---

## 🔍 Level 2.5: Integration Verification (NEW)

### Critical Pages ที่ต้อง Screenshot

```typescript
const CRITICAL_PAGES = [
  '/',                    // Homepage
  '/login',               // User Login
  '/shop',                // Shop/Products (ถ้ามี)
  '/admin/login',         // Admin Login (ถ้ามี)
];
```

### วิธีใช้

บอก Lovable AI:
```
Screenshot ทุก Critical Pages เพื่อตรวจสอบ Level 2.5
```

### What to Check

- ✅ Header/Footer แสดงผลถูกต้อง
- ✅ Main content ไม่ว่างเปล่า
- ✅ Forms แสดงผลครบ
- ❌ Blank/White screens = FAIL

---

## 🔧 Customization Guide

### Step 1: ปรับ Critical Pages

แก้ไข `smoke-test.ts`:

```typescript
export const CRITICAL_PAGES = [
  '/',                    // Homepage
  '/login',               // Login
  '/dashboard',           // เพิ่มหน้าสำคัญของ Project
  '/products',            // เพิ่มหน้าสำคัญของ Project
];
```

### Step 2: ปรับ Page Checks

```typescript
export const PAGE_CHECKS: PageCheck[] = [
  {
    path: '/dashboard',
    name: 'Dashboard',
    description: 'หน้า Dashboard หลัก',
    requiredElements: ['Stats Cards', 'Charts', 'Navigation'],
  },
  // เพิ่มหน้าอื่นๆ
];
```

### Step 3: แก้ไข types.ts

เพิ่ม Business-specific types:

```typescript
export interface ProductData {
  id: string;
  productName: string;      // camelCase
  price: number;
  createdAt: string;
}

export interface IDataAdapter {
  // ... existing methods
  getProducts(): Promise<ProductData[]>;
  createProduct(product: Omit<ProductData, 'id'>): Promise<string>;
}
```

---

## 🔄 Switch Between Adapters

### Development (Supabase)

```typescript
// src/lib/adapter.ts
import { SupabaseAdapter } from '@/adapters/supabase-adapter';
export const dataAdapter = new SupabaseAdapter();
```

### Production (API)

```typescript
// src/lib/adapter.ts
import { APIAdapter } from '@/adapters/api-adapter';
const API_BASE_URL = import.meta.env.VITE_API_URL;
export const dataAdapter = new APIAdapter(API_BASE_URL);
```

### Environment-based Switch

```typescript
const USE_API = import.meta.env.VITE_USE_API === 'true';
export const dataAdapter = USE_API 
  ? new APIAdapter(import.meta.env.VITE_API_URL)
  : new SupabaseAdapter();
```

---

## 📊 Pre-Delivery Checklist v1.1

```markdown
## 🚀 Pre-Delivery Checklist v1.1

### Level 1: Code Verification
- [ ] TypeScript compile สำเร็จ
- [ ] ESLint ไม่มี errors
- [ ] Naming conventions ถูกต้อง

### Level 2: Runtime Verification
- [ ] Console ไม่มี errors
- [ ] Network requests ไม่มี 4xx/5xx

### Level 2.5: Integration Verification
- [ ] Screenshot / : ✅
- [ ] Screenshot /login : ✅
- [ ] Screenshot หน้าสำคัญอื่นๆ : ✅
- [ ] ไม่มี blank screens

### Level 3: Data Verification
- [ ] Edge Functions return 200 OK
- [ ] Response format เป็น camelCase
- [ ] Database queries ถูกต้อง

### Final
- [ ] ทุก Level ผ่าน

**สถานะ: ส่งมอบได้ ✅**
```

---

## 📚 Related Documents

- [PROJECT-STANDARD-AGREEMENT.md](docs/PROJECT-STANDARD-AGREEMENT.md) - เอกสารหลัก LPSA v1.1
- [NAMING-STANDARD.md](docs/NAMING-STANDARD.md) - มาตรฐานการตั้งชื่อโดยละเอียด
- [QA-PROTOCOL.md](docs/QA-PROTOCOL.md) - โปรโตคอลการตรวจสอบ 4 ระดับ

---

## 🏷️ Version History

| Version | Date | Changes |
|---------|------|---------|
| v1.0 | 2025-01-18 | Initial release with 3 levels |
| v1.1 | 2025-01-18 | Added Level 2.5, Smoke Test, Pre-Delivery Checklist, Edge Function verification |

---

## 📝 License

MIT - ใช้ได้อิสระกับทุก Project
