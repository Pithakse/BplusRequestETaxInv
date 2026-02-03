# Tax Invoice System - REST API Integration Guide

## ภาพรวม (Overview)

คู่มือนี้อธิบายวิธีการพัฒนา REST API สำหรับระบบจัดการใบกำกับภาษี เพื่อให้ทำงานร่วมกับ Frontend ที่พัฒนาแล้ว

---

## ⚠️ สำคัญ: ระบบรองรับ 2 โหมดการทำงาน

| โหมด | Backend | Environment Variable | เอกสารประกอบ |
|------|---------|---------------------|--------------|
| **Supabase Mode** (Default) | PostgreSQL via Supabase | ไม่ต้องตั้งค่า หรือ `VITE_USE_API=false` | ใช้ Supabase SDK โดยตรง |
| **Custom API Mode** | Node.js + MSSQL | `VITE_USE_API=true` | คู่มือนี้ + `docs/api-spec.yaml` |

**ดูรายละเอียด Authentication ทั้ง 2 โหมดได้ที่:** [`docs/AUTH-GUIDE.md`](./AUTH-GUIDE.md)

---

## การเปิดใช้งาน API Mode

### 1. ตั้งค่า Environment Variables

สร้างไฟล์ `.env` หรือตั้งค่าใน environment:

```env
VITE_USE_API=true
VITE_API_BASE_URL=https://your-api-domain.com
```

### 2. การสลับระหว่าง Supabase และ REST API

ระบบมี Adapter Pattern ที่สามารถสลับระหว่าง:
- **Supabase Adapter**: ใช้สำหรับเชื่อมต่อกับ Supabase (default)
- **API Adapter**: ใช้สำหรับเชื่อมต่อกับ REST API ภายนอก

การตั้งค่าอยู่ในไฟล์ `src/lib/api-config.ts`:

```typescript
const USE_API = import.meta.env.VITE_USE_API === 'true';
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export const dataAdapter: IDataAdapter = USE_API
  ? new APIAdapter(API_BASE_URL)
  : new SupabaseAdapter();

export const isApiMode = USE_API;
```

### 3. Adapter Methods ที่รองรับ

ทั้ง `SupabaseAdapter` และ `APIAdapter` รองรับ methods ต่อไปนี้:

| Method | Description | Supabase | API |
|--------|-------------|----------|-----|
| `findBuyerBySearch()` | ค้นหา Buyer | ✅ | ✅ |
| `findBuyerById()` | ดึง Buyer จาก ID | ✅ | ✅ |
| `createBuyer()` | สร้าง Buyer ใหม่ | ✅ | ✅ |
| `validatePosStore()` | ตรวจสอบร้านค้า | ✅ | ✅ |
| `getPosStores()` | ดึงรายการร้านค้า | ✅ | ✅ |
| `createPosStore()` | สร้างร้านค้าใหม่ | ✅ | ✅ |
| `updatePosStore()` | อัพเดทร้านค้า | ✅ | ✅ |
| `checkShortInvoiceExists()` | ตรวจสอบใบกำกับซ้ำ | ✅ | ✅ |
| `createInvoiceRequest()` | สร้างคำขอใบกำกับ | ✅ | ✅ |
| `getInvoiceRequests()` | ดึงรายการคำขอ | ✅ | ✅ |
| `getInvoiceItems()` | ดึงรายการสินค้า | ✅ | ✅ |
| `updateInvoiceItem()` | อัพเดทรายการสินค้า | ✅ | ✅ |
| `getInvoiceSummary()` | ดึงสรุปใบกำกับ | ✅ | ✅ |
| `updateInvoiceSummary()` | อัพเดทสรุป | ✅ | ✅ |
| `getUserRole()` | ดึง Role ของ User | ✅ | ✅ |
| `getUsersWithRoles()` | ดึงรายการ Users | ✅ | ✅ |
| `addUserRole()` | เพิ่ม Role | ✅ | ✅ |
| `removeUserRole()` | ลบ Role | ✅ | ✅ |
| `checkAdminExists()` | ตรวจสอบ Admin | ✅ | ✅ |
| `updateInvoiceRequest()` | อัพเดทคำขอใบกำกับ | ✅ | ✅ |
| `setupFirstAdmin()` | สร้าง Admin แรก | ❌ | ✅ |

---

## Supabase Edge Functions (Lovable Cloud)

### Base URL

```
https://auncvqtbejdbmncumdvv.supabase.co/functions/v1
```

### Authentication

ทุก request ที่เรียก Edge Functions (ยกเว้น `dbd-lookup` และ `rd-vat-lookup`) ต้องมี headers:

| Header | Value | Description |
|--------|-------|-------------|
| `Authorization` | `Bearer {access_token}` | JWT token จาก Supabase Auth |
| `apikey` | `{supabase_anon_key}` | Supabase anonymous key |

### 1. Get Invoice Requests

ดึงรายการคำขอใบกำกับภาษีพร้อมตัวกรอง

```bash
curl -X GET "https://auncvqtbejdbmncumdvv.supabase.co/functions/v1/get-invoice-requests?posTaxId=0105556123456&branchNo=00001&status=pending&page=1&limit=50" \
  -H "Authorization: Bearer {access_token}" \
  -H "apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `posTaxId` | string | ✅ Yes | เลขผู้เสียภาษีร้านค้า 13 หลัก |
| `branchNo` | string | No | เลขสาขา 5 หลัก |
| `status` | string | No | `pending`, `completed`, `cancelled` |
| `startDate` | date | No | วันที่เริ่มต้น (YYYY-MM-DD) |
| `endDate` | date | No | วันที่สิ้นสุด (YYYY-MM-DD) |
| `buyerTaxId` | string | No | เลขผู้เสียภาษีผู้ซื้อ 13 หลัก |
| `page` | integer | No | หน้าที่ต้องการ (default: 1) |
| `limit` | integer | No | จำนวนต่อหน้า (default: 50, max: 100) |

**Response 200 (application/json):**

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "shortInvoiceNo": "INV-2025-001",
      "branchNo": "00001",
      "invoiceDate": "2025-01-14",
      "amount": 1070.0,
      "totalAmount": 1070.0,
      "status": "pending",
      "channel": "WEB",
      "pdfUrl": null,
      "createdAt": "2025-01-14T10:30:00Z",
      "updatedAt": "2025-01-14T10:30:00Z",
      "buyer": {
        "entityType": "company",
        "companyName": "บริษัท ตัวอย่าง จำกัด",
        "companyTaxId": "0105556123456",
        "branchNumber": "00000",
        "branchName": "สำนักงานใหญ่",
        "addressLine": "123 ถนนสุขุมวิท",
        "subDistrict": "คลองเตย",
        "district": "คลองเตย",
        "province": "กรุงเทพมหานคร",
        "zipCode": "10110",
        "phone": "021234567",
        "email": "buyer@example.com"
      },
      "formattedBuyerAddress": "123 ถนนสุขุมวิท ต.คลองเตย อ.คลองเตย จ.กรุงเทพมหานคร 10110",
      "buyerDisplayName": "บริษัท ตัวอย่าง จำกัด (สำนักงานใหญ่ - สาขา 00000)",
      "buyerTaxId": "0105556123456",
      "store": {
        "posTaxId": "0105556123456",
        "branchNo": "00001",
        "storeName": "ร้านค้าตัวอย่าง",
        "branchName": "สาขาหลัก",
        "addressLine": "99 ถนนสุขุมวิท",
        "subDistrict": "บางนา",
        "district": "บางนา",
        "province": "กรุงเทพมหานคร",
        "zipCode": "10260",
        "phone": "021234567",
        "email": "store@example.com"
      },
      "formattedStoreAddress": "99 ถนนสุขุมวิท ต.บางนา อ.บางนา จ.กรุงเทพมหานคร 10260"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 100,
    "totalPages": 2
  },
  "filters": {
    "status": "pending",
    "posTaxId": "0105556123456",
    "branchNo": "00001",
    "startDate": "2025-01-01",
    "endDate": "2025-01-31",
    "buyerTaxId": null
  }
}
```

**Error Response (application/problem+json - RFC7807):**

```json
{
  "type": "https://example.com/errors/invalid-token",
  "title": "Invalid or Expired Token",
  "status": 401,
  "detail": "The provided access token is invalid or has expired.",
  "instance": "/functions/v1/get-invoice-requests"
}

### 2. Get POS Store Summary

ดึงสรุปข้อมูลร้านค้า รองรับ 2 โหมด: Total และ Daily

**Total Mode:**

```bash
curl -X GET "https://auncvqtbejdbmncumdvv.supabase.co/functions/v1/get-pos-store-summary?posTaxId=0105556123456&mode=total&startDate=2025-01-01&endDate=2025-01-31" \
  -H "Authorization: Bearer {access_token}" \
  -H "apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Daily Mode:**

```bash
curl -X GET "https://auncvqtbejdbmncumdvv.supabase.co/functions/v1/get-pos-store-summary?posTaxId=0105556123456&mode=daily&startDate=2025-01-01&endDate=2025-01-31" \
  -H "Authorization: Bearer {access_token}" \
  -H "apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `posTaxId` | string | No | เลขผู้เสียภาษีร้านค้า 13 หลัก |
| `branchNo` | string | No | เลขสาขา 5 หลัก |
| `startDate` | date | No | วันที่เริ่มต้น (YYYY-MM-DD) |
| `endDate` | date | No | วันที่สิ้นสุด (YYYY-MM-DD) |
| `mode` | string | No | `total` (default) หรือ `daily` |

**Response 200 (Total Mode, application/json):**

```json
{
  "success": true,
  "mode": "total",
  "data": [
    {
      "posTaxId": "0105556123456",
      "storeName": "ร้านค้าตัวอย่าง",
      "branchNumber": "00001",
      "branchName": "สาขาหลัก",
      "totalInvoices": 150,
      "totalAmount": 500000.0,
      "totalUniqueBuyers": 75,
      "statusBreakdown": {
        "pending": 10,
        "completed": 135,
        "cancelled": 5
      }
    }
  ],
  "filters": {
    "posTaxId": "0105556123456",
    "startDate": "2025-01-01",
    "endDate": "2025-01-31"
  }
}
```

**Response 200 (Daily Mode, application/json):**

```json
{
  "success": true,
  "mode": "daily",
  "data": [
    {
      "summaryDate": "2025-01-14",
      "posTaxId": "0105556123456",
      "storeName": "ร้านค้าตัวอย่าง",
      "branchNumber": "00001",
      "branchName": "สาขาหลัก",
      "totalInvoices": 5,
      "totalAmount": 15000.0,
      "totalUniqueBuyers": 4,
      "statusBreakdown": {
        "pending": 1,
        "completed": 4,
        "cancelled": 0
      }
    }
  ],
  "filters": {
    "posTaxId": "0105556123456",
    "startDate": "2025-01-01",
    "endDate": "2025-01-31"
  }
}
```

**Error Response (application/problem+json - RFC7807):**

```json
{
  "type": "https://example.com/errors/database-function-error",
  "title": "Database Function Error",
  "status": 500,
  "detail": "An unexpected error occurred while generating total store summary.",
  "instance": "/functions/v1/get-pos-store-summary"
}

### 3. DBD Lookup (ไม่ต้อง Authentication)

ค้นหาข้อมูลบริษัทจากกรมพัฒนาธุรกิจการค้า

```bash
curl -X POST "https://auncvqtbejdbmncumdvv.supabase.co/functions/v1/dbd-lookup" \
  -H "Content-Type: application/json" \
  -d '{"juristicId": "0105556123456"}'
```

**Request Body:**

```json
{
  "juristicId": "0105556123456"
}
```

**Response 200:**

```json
{
  "success": true,
  "data": {
    "juristicId": "0105556123456",
    "juristicNameTH": "บริษัท ตัวอย่าง จำกัด",
    "juristicNameEN": "Example Company Limited",
    "juristicType": "บริษัทจำกัด",
    "registeredDate": "2012-05-15",
    "registeredCapital": 1000000,
    "status": "ยังดำเนินกิจการอยู่",
    "address": {
      "addressLine": "123 ถนนสุขุมวิท",
      "subDistrict": "คลองเตย",
      "district": "คลองเตย",
      "province": "กรุงเทพมหานคร",
      "zipCode": "10110"
    }
  }
}
```

**Response 404:**

```json
{
  "success": false,
  "error": "Company not found"
}
```

### 4. RD VAT Lookup (ไม่ต้อง Authentication)

ค้นหาข้อมูลการจดทะเบียนภาษีมูลค่าเพิ่มจากกรมสรรพากร

```bash
curl -X POST "https://auncvqtbejdbmncumdvv.supabase.co/functions/v1/rd-vat-lookup" \
  -H "Content-Type: application/json" \
  -d '{"taxId": "0105556123456", "branchNumber": "00000"}'
```

**Request Body:**

```json
{
  "taxId": "0105556123456",
  "branchNumber": "00000"
}
```

**Response 200:**

```json
{
  "success": true,
  "data": {
    "taxId": "0105556123456",
    "branchNumber": "00000",
    "branchName": "สำนักงานใหญ่",
    "companyNameTH": "บริษัท ตัวอย่าง จำกัด",
    "isVatRegistered": true,
    "vatRegistrationDate": "2012-06-01",
    "address": {
      "addressLine": "123 ถนนสุขุมวิท",
      "subDistrict": "คลองเตย",
      "district": "คลองเตย",
      "province": "กรุงเทพมหานคร",
      "zipCode": "10110"
    }
  }
}
```

---

## API Endpoints ที่ต้องพัฒนา (Custom API Mode)

### 1. Buyer Management (การจัดการข้อมูลผู้ซื้อ)

#### 1.1 ค้นหาผู้ซื้อ
```http
GET /api/buyers/search?q={query}&type={entityType}&posTaxId={posTaxId}
```

**Parameters:**
- `q`: ข้อความค้นหา (เลขบัตรประชาชนหรือเลขประจำตัวผู้เสียภาษี)
- `type`: `individual` หรือ `company`
- `posTaxId`: เลขผู้เสียภาษีของร้านค้า (13 หลัก)

**Response 200:**
```json
{
  "id": "uuid",
  "entityType": "individual",
  "citizenId": "1234567890123",
  "titleNameTh": "นาย",
  "firstNameTh": "สมชาย",
  "lastNameTh": "ใจดี",
  "address": {
    "houseNo": "123",
    "moo": "1",
    "soi": "สุขุมวิท 1",
    "street": "ถนนสุขุมวิท",
    "subDistrict": "คลองเตย",
    "district": "คลองเตย",
    "province": "กรุงเทพมหานคร",
    "postcode": "10110"
  },
  "email": "somchai@example.com",
  "phoneNumber": "0812345678"
}
```

**Response 404:**
```json
{
  "error": "Buyer not found"
}
```

#### 1.2 ดึงข้อมูลผู้ซื้อจาก ID
```http
GET /api/buyers/{id}
```

**Response 200:** เหมือนกับ endpoint ค้นหา

#### 1.3 สร้างผู้ซื้อใหม่
```http
POST /api/buyers
Content-Type: application/json
```

**Request Body (Individual):**
```json
{
  "entityType": "individual",
  "citizenId": "1234567890123",
  "titleNameTh": "นาย",
  "firstNameTh": "สมชาย",
  "lastNameTh": "ใจดี",
  "address": {
    "buildingName": "",
    "roomNo": "",
    "floor": "",
    "village": "",
    "houseNo": "123",
    "moo": "1",
    "soi": "สุขุมวิท 1",
    "street": "ถนนสุขุมวิท",
    "subDistrict": "คลองเตย",
    "district": "คลองเตย",
    "province": "กรุงเทพมหานคร",
    "postcode": "10110"
  },
  "email": "somchai@example.com",
  "phoneNumber": "0812345678",
  "posTaxId": "0123456789012"
}
```

**Request Body (Company):**
```json
{
  "entityType": "company",
  "companyTaxId": "0123456789012",
  "companyName": "บริษัท ตัวอย่าง จำกัด",
  "branchNumber": "00000",
  "branchName": "สำนักงานใหญ่",
  "address": {
    "buildingName": "อาคารตัวอย่าง",
    "roomNo": "101",
    "floor": "10",
    "houseNo": "123",
    "street": "ถนนสุขุมวิท",
    "subDistrict": "คลองเตย",
    "district": "คลองเตย",
    "province": "กรุงเทพมหานคร",
    "postcode": "10110"
  },
  "email": "contact@company.com",
  "phoneNumber": "021234567",
  "posTaxId": "0123456789012"
}
```

**Response 201:**
```json
{
  "buyerId": "uuid"
}
```

### 2. POS Store Management (การจัดการข้อมูลร้านค้า)

#### 2.1 ตรวจสอบความถูกต้องของร้านค้า
```http
GET /api/pos-stores/validate/{posTaxId}
```

**Response 200:**
```json
{
  "isValid": true,
  "storeName": "ร้านค้าตัวอย่าง"
}
```

#### 2.2 ดึงข้อมูลร้านค้า
```http
GET /api/pos-stores/{posTaxId}
```

**Response 200:**
```json
{
  "storeName": "ร้านค้าตัวอย่าง",
  "supportMessage": "หากมีข้อสงสัย กรุณาติดต่อ",
  "phone": "02-123-4567",
  "email": "support@store.com"
}
```

### 3. Short Invoice Management (การจัดการใบกำกับภาษีอย่างย่อ)

#### 3.1 ตรวจสอบว่าเลขที่ใบกำกับภาษีมีอยู่แล้วหรือไม่
```http
GET /api/short-invoices/check?shortInvoiceNo={invoiceNo}&posTaxId={posTaxId}
```

**Response 200:**
```json
{
  "exists": false
}
```

### 4. Invoice Request Management (การจัดการคำขอใบกำกับภาษีเต็มรูป)

#### 4.1 สร้างคำขอใบกำกับภาษี
```http
POST /api/invoice-requests
Content-Type: application/json
```

**Request Body:**
```json
{
  "shortInvoice": {
    "posTaxId": "0123456789012",
    "shortInvoiceNo": "INV-2024-001",
    "invoiceDate": "2024-01-15",
    "items": [
      {
        "sequence": 1,
        "description": "สินค้าตัวอย่าง",
        "quantity": 2,
        "unitPrice": 100.00,
        "discount": 0,
        "vatType": "vat"
      }
    ]
  },
  "buyer": {
    "entityType": "individual",
    "citizenId": "1234567890123",
    "titleNameTh": "นาย",
    "firstNameTh": "สมชาย",
    "lastNameTh": "ใจดี",
    "address": { ... }
  },
  "buyerId": "uuid-from-create-buyer-response"
}
```

**Response 201:**
```json
{
  "requestId": "uuid"
}
```

#### 4.2 ดึงรายการคำขอใบกำกับภาษี
```http
GET /api/invoice-requests?status={status}&startDate={date}&endDate={date}&page={page}&limit={limit}
```

**Query Parameters:**
- `status` (optional): `pending`, `completed`, `cancelled`
- `startDate` (optional): ISO 8601 date format
- `endDate` (optional): ISO 8601 date format
- `page` (optional): หมายเลขหน้า (default: 1)
- `limit` (optional): จำนวนรายการต่อหน้า (default: 20, max: 100)

**Response 200:**
```json
[
  {
    "id": "uuid",
    "shortInvoice": { ... },
    "buyer": { ... },
    "buyerId": "uuid",
    "status": "pending",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
]
```

#### 4.3 ดึงข้อมูลคำขอใบกำกับภาษีตาม ID
```http
GET /api/invoice-requests/{id}
```

**Response 200:** เหมือนกับรายการใน array ของ endpoint 4.2

---

## ข้อกำหนดสำคัญ (Important Requirements)

### 1. Data Validation

#### เลขบัตรประชาชน (Citizen ID)
- ต้องเป็นตัวเลข 13 หลัก
- Pattern: `^\d{13}$`

#### เลขผู้เสียภาษี (Tax ID)
- ต้องเป็นตัวเลข 13 หลัก
- Pattern: `^\d{13}$`

#### รหัสไปรษณีย์ (Postcode)
- ต้องเป็นตัวเลข 5 หลัก
- Pattern: `^\d{5}$`

#### อีเมล
- ต้องเป็นรูปแบบอีเมลที่ถูกต้อง
- Pattern: RFC 5322

### 2. Error Handling

ทุก endpoint ต้องส่ง error response ในรูปแบบ:

```json
{
  "error": "Error message in Thai or English",
  "code": "ERROR_CODE",
  "details": { ... }
}
```

**HTTP Status Codes:**
- `200`: Success
- `201`: Created
- `400`: Bad Request (invalid data)
- `401`: Unauthorized
- `403`: Forbidden
- `404`: Not Found
- `500`: Internal Server Error

### 3. Date Format

ใช้ ISO 8601 format:
- Date: `YYYY-MM-DD` (e.g., "2024-01-15")
- DateTime: `YYYY-MM-DDTHH:mm:ssZ` (e.g., "2024-01-15T10:30:00Z")

### 4. Pagination

สำหรับ endpoints ที่ส่งรายการข้อมูล:
- ใช้ query parameters: `page` และ `limit`
- Default: `page=1`, `limit=20`
- Maximum limit: `100`

### 5. Authentication & Security

**แนะนำ:**
- ใช้ API Key หรือ JWT สำหรับ authentication
- ส่ง API Key ผ่าน header: `Authorization: Bearer {token}`
- รองรับ HTTPS เท่านั้น
- ทำ rate limiting เพื่อป้องกัน abuse

---

## การทดสอบ (Testing)

### ใช้ Swagger UI

1. เปิดไฟล์ `docs/api-spec.yaml` ด้วย [Swagger Editor](https://editor.swagger.io/)
2. ทดสอบ API endpoints ตามที่กำหนด

### ใช้ Postman

1. Import `docs/postman/EdgeFunctions.postman_collection.json` เข้า Postman
2. ตั้งค่า environment variables:
   - `base_url`: URL ของ Supabase project
   - `anon_key`: Supabase anonymous key
   - `access_token`: JWT token จากการ login

### การทดสอบกับ Frontend

1. ตั้งค่า environment variables:
   ```env
   VITE_USE_API=true
   VITE_API_BASE_URL=http://localhost:8000
   ```

2. เริ่ม frontend:
   ```bash
   npm run dev
   ```

3. ทดสอบการทำงานทั้งระบบ

---

## ตัวอย่าง Implementation (Example)

### Node.js + Express

```javascript
const express = require('express');
const app = express();

app.use(express.json());

// Search buyer
app.get('/api/buyers/search', async (req, res) => {
  const { q, type, posTaxId } = req.query;
  
  try {
    // Query database
    const buyer = await db.buyers.findOne({
      where: {
        [type === 'individual' ? 'citizenId' : 'companyTaxId']: q,
        posTaxId: posTaxId
      }
    });
    
    if (!buyer) {
      return res.status(404).json({ error: 'Buyer not found' });
    }
    
    res.json(buyer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create buyer
app.post('/api/buyers', async (req, res) => {
  try {
    const buyer = await db.buyers.create(req.body);
    res.status(201).json({ buyerId: buyer.id });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.listen(8000, () => {
  console.log('API server running on port 8000');
});
```

---

## Database Schema แนะนำ

### Table: buyers
```sql
CREATE TABLE buyers (
  id UUID PRIMARY KEY,
  entity_type VARCHAR(10) NOT NULL, -- 'individual' or 'company'
  
  -- For individuals
  citizen_id VARCHAR(13),
  title_name_th VARCHAR(50),
  first_name_th VARCHAR(100),
  last_name_th VARCHAR(100),
  title_name_en VARCHAR(50),
  first_name_en VARCHAR(100),
  last_name_en VARCHAR(100),
  
  -- For companies
  company_tax_id VARCHAR(13),
  company_name_th VARCHAR(200),
  company_name_en VARCHAR(200),
  branch_number VARCHAR(5),
  branch_name VARCHAR(100),
  
  -- Common fields
  pos_tax_id VARCHAR(13) NOT NULL,
  address JSONB NOT NULL,
  email VARCHAR(100),
  phone_number VARCHAR(20),
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  INDEX idx_citizen_id (citizen_id, pos_tax_id),
  INDEX idx_company_tax_id (company_tax_id, pos_tax_id)
);
```

### Table: pos_stores
```sql
CREATE TABLE pos_stores (
  id UUID PRIMARY KEY,
  tax_id VARCHAR(13) UNIQUE NOT NULL,
  store_name VARCHAR(200) NOT NULL,
  branch_number VARCHAR(5) NOT NULL DEFAULT '00000',
  branch_name VARCHAR(200) NOT NULL DEFAULT 'สำนักงานใหญ่',
  address JSONB NOT NULL,
  phone VARCHAR(50),
  email VARCHAR(100),
  support_message TEXT,
  logo_url VARCHAR(500),
  max_backdate_days INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT TRUE,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE (tax_id, branch_number)
);
```

### Table: invoice_requests
```sql
CREATE TABLE invoice_requests (
  id UUID PRIMARY KEY,
  short_invoice_no VARCHAR(100) NOT NULL,
  invoice_date DATE NOT NULL,
  amount DECIMAL(18,2) DEFAULT 0,
  pos_tax_id VARCHAR(13) NOT NULL,
  branch_no VARCHAR(5) NOT NULL DEFAULT '00000',
  buyer_id UUID REFERENCES buyers(id),
  status VARCHAR(20) DEFAULT 'pending', -- pending, completed, cancelled
  channel VARCHAR(20) DEFAULT 'WEB', -- WEB, LINE
  pdf_url VARCHAR(500),
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE (short_invoice_no, pos_tax_id, branch_no)
);
```

---

## อ้างอิง (References)

- OpenAPI Spec: `docs/api-spec.yaml`
- Authentication Guide: `docs/AUTH-GUIDE.md`
- Postman Collection: `docs/postman/EdgeFunctions.postman_collection.json`
- Database Schema (MSSQL): `docs/mssql-schema.sql`
