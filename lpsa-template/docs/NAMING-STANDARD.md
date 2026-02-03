# API and Data Naming Standard
## LPSA v1.0 - Naming Convention

> มาตรฐานการตั้งชื่อสำหรับ Web App, API, และ Database

---

## 📋 สารบัญ

1. [Scope](#scope)
2. [Core Principles](#core-principles)
3. [API/JSON/TypeScript Rules](#apijsontypescript-rules)
4. [Database Rules](#database-rules)
5. [REST API Endpoints](#rest-api-endpoints)
6. [Mapping Rules](#mapping-rules)
7. [Examples](#examples)

---

## Scope

มาตรฐานนี้ครอบคลุม:

- OpenAPI Specification
- REST API Request/Response
- TypeScript Types และ Interfaces
- Database Schema (PostgreSQL/MSSQL)

---

## Core Principles

### Single Source of Truth

OpenAPI Spec คือ Master สำหรับ Request/Response Data

### Layer-Specific Conventions

| Layer | Convention | ตัวอย่าง |
|-------|------------|---------|
| API/JSON | camelCase | `posTaxId`, `createdAt` |
| TypeScript | camelCase | `posTaxId: string` |
| Database | snake_case | `pos_tax_id`, `created_at` |
| REST Endpoints | kebab-case | `/api/pos-stores` |

### Mapping Layer

การแปลง snake_case ↔ camelCase ต้องทำใน Adapter Layer

---

## API/JSON/TypeScript Rules

### Field Names

```typescript
// ✅ ถูกต้อง - camelCase
interface UserData {
  userId: string;
  firstName: string;
  lastName: string;
  createdAt: string;
}

// ❌ ผิด - snake_case
interface UserData {
  user_id: string;
  first_name: string;
}
```

### Boolean Fields

ต้องมี Prefix: `is`, `has`, `can`, `should`

```typescript
// ✅ ถูกต้อง
isActive: boolean;
hasPermission: boolean;
canEdit: boolean;
shouldNotify: boolean;

// ❌ ผิด
active: boolean;
permission: boolean;
```

### Timestamp Fields

ใช้ Suffix `At` และ Format ISO-8601

```typescript
// ✅ ถูกต้อง
createdAt: string;    // "2025-01-18T10:30:00Z"
updatedAt: string;
deletedAt: string | null;

// ❌ ผิด
createDate: string;
created_at: string;
```

### Date Fields

ใช้ Suffix `Date` และ Format `YYYY-MM-DD`

```typescript
// ✅ ถูกต้อง
invoiceDate: string;  // "2025-01-18"
dueDate: string;

// ❌ ผิด
invoice_date: string;
invoiceAt: string;    // ใช้ At สำหรับ timestamp
```

### ID Fields

```typescript
// Primary Key
id: string;           // UUID

// Foreign Keys
userId: string;       // references users.id
invoiceId: string;    // references invoices.id

// Business IDs
posTaxId: string;     // Tax ID (not UUID)
citizenId: string;    // National ID
```

---

## Database Rules

### Table Names

ใช้ snake_case และ plural

```sql
-- ✅ ถูกต้อง
CREATE TABLE pos_stores (...);
CREATE TABLE invoice_items (...);
CREATE TABLE user_roles (...);

-- ❌ ผิด
CREATE TABLE PosStore (...);
CREATE TABLE invoice_item (...);
```

### Column Names

ใช้ snake_case

```sql
-- ✅ ถูกต้อง
CREATE TABLE users (
  id UUID PRIMARY KEY,
  first_name TEXT,
  last_name TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ❌ ผิด
CREATE TABLE users (
  id UUID PRIMARY KEY,
  firstName TEXT,
  isActive BOOLEAN
);
```

### Primary Key

```sql
id UUID PRIMARY KEY DEFAULT gen_random_uuid()
```

### Foreign Key

```sql
-- Format: <referenced_table_singular>_id
user_id UUID REFERENCES users(id),
invoice_id UUID REFERENCES invoices(id)
```

### Timestamps

```sql
created_at TIMESTAMPTZ DEFAULT now(),
updated_at TIMESTAMPTZ DEFAULT now()
```

---

## REST API Endpoints

### Base Path

ทุก Endpoint ต้องขึ้นต้นด้วย `/api/`

### Resource Names

ใช้ plural nouns และ kebab-case

```
✅ /api/pos-stores
✅ /api/invoice-items
✅ /api/user-roles

❌ /api/posStore
❌ /api/invoice_items
```

### CRUD Operations

| Operation | Method | Endpoint |
|-----------|--------|----------|
| List | GET | `/api/items` |
| Get One | GET | `/api/items/:id` |
| Create | POST | `/api/items` |
| Update | PUT | `/api/items/:id` |
| Partial Update | PATCH | `/api/items/:id` |
| Delete | DELETE | `/api/items/:id` |

### Query Parameters

ใช้ camelCase (เหมือน JSON)

```
GET /api/items?pageSize=10&sortBy=createdAt&isActive=true
```

### Pagination

```
GET /api/items?page=1&limit=20
```

Response:
```json
{
  "data": [...],
  "page": 1,
  "limit": 20,
  "total": 100
}
```

---

## Mapping Rules

### Where to Map

Mapping ต้องทำใน Adapter Layer เท่านั้น

```typescript
// SupabaseAdapter - Map snake_case → camelCase
async getItems(): Promise<ItemData[]> {
  const { data } = await supabase.from('items').select('*');
  
  return data.map(row => ({
    id: row.id,
    itemName: row.item_name,      // mapping
    isActive: row.is_active,      // mapping
    createdAt: row.created_at,    // mapping
  }));
}

// APIAdapter - Already camelCase from API
async getItems(): Promise<ItemData[]> {
  const response = await fetch(`${this.baseUrl}/api/items`);
  const json = await response.json();
  return json.data;  // Already camelCase
}
```

### Mapping Table

| Database (snake_case) | TypeScript (camelCase) |
|-----------------------|------------------------|
| `pos_tax_id` | `posTaxId` |
| `branch_number` | `branchNumber` |
| `is_active` | `isActive` |
| `created_at` | `createdAt` |
| `invoice_date` | `invoiceDate` |
| `line_total` | `lineTotal` |

---

## Examples

### Complete Example: POS Store

**Database Schema:**
```sql
CREATE TABLE pos_stores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pos_tax_id TEXT NOT NULL UNIQUE,
  store_name TEXT NOT NULL,
  branch_name TEXT,
  branch_number TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

**TypeScript Interface:**
```typescript
interface PosStoreData {
  id: string;
  posTaxId: string;
  storeName: string;
  branchName: string | null;
  branchNumber: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

**API Response:**
```json
{
  "id": "uuid-here",
  "posTaxId": "1234567890123",
  "storeName": "Test Store",
  "branchName": "Main Branch",
  "branchNumber": "00000",
  "isActive": true,
  "createdAt": "2025-01-18T10:30:00Z",
  "updatedAt": "2025-01-18T10:30:00Z"
}
```

**Adapter Mapping:**
```typescript
// SupabaseAdapter
private mapPosStore(row: any): PosStoreData {
  return {
    id: row.id,
    posTaxId: row.pos_tax_id,
    storeName: row.store_name,
    branchName: row.branch_name,
    branchNumber: row.branch_number,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
```

---

## Checklist

ก่อน Merge ต้องตรวจสอบ:

- [ ] TypeScript types ใช้ camelCase
- [ ] Database columns ใช้ snake_case
- [ ] Boolean fields มี prefix `is/has/can/should`
- [ ] Timestamp fields ใช้ suffix `At`
- [ ] Date fields ใช้ suffix `Date`
- [ ] API endpoints ใช้ kebab-case
- [ ] Mapping อยู่ใน Adapter Layer

---

## Version

**LPSA v1.0** - Naming Standard

Part of Lovable Project Standard Agreement
