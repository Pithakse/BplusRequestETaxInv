# Lovable Project Standard Agreement (LPSA) v1.1

> เอกสารข้อตกลงมาตรฐานสำหรับ Lovable Projects ที่ต้องการ Dual Adapter Architecture

---

## 📋 สารบัญ

1. [Architecture Agreement](#architecture-agreement)
2. [Naming Standard Agreement](#naming-standard-agreement)
3. [Quality Assurance Agreement](#quality-assurance-agreement)
4. [Delivery Agreement](#delivery-agreement)

---

## Architecture Agreement

### Adapter Pattern (บังคับใช้)

โครงสร้าง Directory:

```
src/adapters/
├── types.ts                    # Interfaces ทั้งหมด
├── supabase-adapter.ts         # สำหรับ Development/Testing
├── api-adapter.ts              # สำหรับ Production
├── auth-adapter.ts             # Authentication (ถ้ามี)
└── __tests__/
    ├── adapter-compliance.test.ts
    ├── run-tests.ts
    └── index.ts
```

### Interface First

ต้องกำหนด Interface ก่อน Implementation:

```typescript
// types.ts
export interface IDataAdapter {
  // Define all methods here first
  getItems(): Promise<ItemData[]>;
  createItem(item: Omit<ItemData, 'id'>): Promise<string>;
  updateItem(id: string, item: Partial<ItemData>): Promise<void>;
  deleteItem(id: string): Promise<void>;
}

export interface IAuthAdapter {
  signUp(email: string, password: string): Promise<{ error: any }>;
  signIn(email: string, password: string): Promise<{ session: AuthSession | null; error: any }>;
  signOut(): Promise<{ error: any }>;
  getSession(): Promise<{ session: AuthSession | null; error: any }>;
}
```

### Dual Implementation

ทุก Method ใน Interface ต้องมี Implementation ทั้ง 2 Adapters:

| Adapter | ใช้สำหรับ | Data Source |
|---------|----------|-------------|
| SupabaseAdapter | Development, Testing | Supabase Direct |
| APIAdapter | Production | REST API Backend |

### Switch Mechanism

```typescript
// src/lib/adapter.ts
const USE_API = import.meta.env.VITE_USE_API === 'true';

export const dataAdapter = USE_API 
  ? new APIAdapter(import.meta.env.VITE_API_URL)
  : new SupabaseAdapter();
```

---

## Naming Standard Agreement

### Layer-Specific Conventions

| Layer | Convention | ตัวอย่าง |
|-------|------------|---------|
| Database (PostgreSQL) | snake_case | `pos_tax_id`, `created_at` |
| API Request/Response | camelCase | `posTaxId`, `createdAt` |
| TypeScript Types | camelCase | `posTaxId: string` |
| REST Endpoints | kebab-case | `/api/pos-stores` |

### Mapping Rules

| ประเภท | Database | TypeScript |
|--------|----------|------------|
| Boolean | `is_active` | `isActive` |
| Timestamp | `created_at` | `createdAt` |
| Date | `invoice_date` | `invoiceDate` |
| ID | `pos_tax_id` | `posTaxId` |
| FK | `buyer_id` | `buyerId` |

### Mapping ต้องทำใน Adapter

```typescript
// SupabaseAdapter
async getItems(): Promise<ItemData[]> {
  const { data } = await supabase.from('items').select('*');
  
  // Map snake_case → camelCase
  return data.map(row => ({
    id: row.id,
    itemName: row.item_name,      // mapping
    createdAt: row.created_at,    // mapping
  }));
}
```

---

## Quality Assurance Agreement

### 4-Level Verification (LPSA v1.1)

| Level | ตรวจอะไร | เครื่องมือ | บังคับ |
|-------|----------|-----------|--------|
| 1 | TypeScript compile, ESLint | IDE, Build | ✅ ทุกครั้ง |
| 2 | Console logs, Network requests | lov-read-console-logs | ✅ ทุกครั้ง |
| 2.5 | Screenshot Critical Pages | project_debug--sandbox-screenshot | ✅ ก่อนส่งมอบ |
| 3 | Database queries, Edge Functions | supabase tools | ✅ เมื่อมี DB changes |

### Standard Terminology

| สถานะ | หมายความว่า | ผ่าน Level |
|-------|------------|-----------|
| "Code เขียนเสร็จ" | Code compile สำเร็จ | Level 1 |
| "พร้อมให้ทดสอบ" | Runtime ไม่มี error | Level 1 + 2 |
| "Visual Verified" | Screenshots ผ่าน | Level 1 + 2 + 2.5 |
| "ส่งมอบได้" | ข้อมูลถูกต้อง | Level 1 + 2 + 2.5 + 3 |

### ห้ามใช้คำคลุมเครือ

❌ ห้ามใช้:
- "น่าจะใช้ได้"
- "ลองดู"
- "ไม่น่ามีปัญหา"

✅ ต้องใช้:
- "Code เขียนเสร็จ ผ่าน Level 1"
- "พร้อมให้ทดสอบ ผ่าน Level 1-2"
- "Visual Verified ผ่าน Level 1-2.5"
- "ส่งมอบได้ ผ่าน Level 1-3"

---

## Delivery Agreement

### Pre-Delivery Checklist v1.1

#### Architecture Compliance

- [ ] มี `src/adapters/types.ts` กำหนด Interfaces
- [ ] มี `SupabaseAdapter` implements `IDataAdapter`
- [ ] มี `APIAdapter` implements `IDataAdapter`
- [ ] ทุก Method ใน Interface มี Implementation ทั้ง 2 Adapters
- [ ] มี Switch Mechanism ใน `src/lib/adapter.ts`

#### Naming Compliance

- [ ] Database ใช้ snake_case
- [ ] TypeScript ใช้ camelCase
- [ ] REST Endpoints ใช้ kebab-case
- [ ] มี Mapping Layer ใน Adapter

#### QA Compliance

- [ ] Level 1: TypeScript compile สำเร็จ
- [ ] Level 2: Console ไม่มี errors
- [ ] Level 2.5: Screenshot Critical Pages ผ่าน
- [ ] Level 3: Data mapping ถูกต้อง

#### Edge Function Compliance

- [ ] ทุก Edge Function return 200 OK
- [ ] Response format เป็น camelCase
- [ ] Error handling ทำงานถูกต้อง
- [ ] Auth/JWT verification ทำงาน (ถ้ามี)

### Switch to Production

```bash
# .env.production
VITE_USE_API=true
VITE_API_URL=https://api.your-domain.com

# Build
npm run build
```

---

## 📚 Related Documents

- [NAMING-STANDARD.md](NAMING-STANDARD.md) - รายละเอียดมาตรฐานการตั้งชื่อ
- [QA-PROTOCOL.md](QA-PROTOCOL.md) - รายละเอียดโปรโตคอลการตรวจสอบ

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| v1.0 | 2025-01-18 | Initial release |
| v1.1 | 2025-01-18 | Added Level 2.5, Edge Function verification, Pre-Delivery Checklist v1.1 |

---

## Version

**LPSA v1.1** - Lovable Project Standard Agreement

สร้างสำหรับ Lovable AI Projects with Dual Adapter Architecture
