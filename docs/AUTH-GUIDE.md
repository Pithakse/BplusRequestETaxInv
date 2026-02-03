# Authentication Guide - Tax Invoice System

คู่มือนี้อธิบายวิธีการ Authentication สำหรับระบบใบกำกับภาษี ซึ่งรองรับ **2 โหมด** การทำงาน

---

## สารบัญ (Table of Contents)

1. [ภาพรวม (Overview)](#ภาพรวม-overview)
2. [Mode 1: Supabase Mode (Default)](#mode-1-supabase-mode-default)
3. [Mode 2: Custom API Mode (MSSQL/REST)](#mode-2-custom-api-mode-mssqlrest)
4. [Edge Function Authentication](#edge-function-authentication)
5. [การเลือกใช้งาน Mode](#การเลือกใช้งาน-mode)
6. [ตัวอย่าง Request/Response](#ตัวอย่าง-requestresponse)
7. [การจัดการ Session](#การจัดการ-session)
8. [Error Handling](#error-handling)

---

## ภาพรวม (Overview)

| คุณสมบัติ | Supabase Mode | Custom API Mode |
|----------|---------------|-----------------|
| Backend | PostgreSQL (Supabase) | MSSQL + Node.js |
| Auth Provider | Supabase Auth | Custom JWT |
| Environment | `VITE_USE_API=false` หรือไม่ตั้งค่า | `VITE_USE_API=true` |
| Admin Setup | ไม่จำเป็น (ใช้ Supabase Dashboard) | จำเป็น (ใช้ `/api/admin/setup`) |

---

## Mode 1: Supabase Mode (Default)

### การตั้งค่า

ไม่ต้องตั้งค่าอะไรเพิ่มเติม ระบบจะใช้ Supabase โดยอัตโนมัติ

```env
# .env (optional - default values)
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key
```

### Authentication Endpoints

Supabase ใช้ REST API มาตรฐานผ่าน URL ของโปรเจค:

```
Base URL: https://{project-id}.supabase.co
```

#### 1. Register (Sign Up)

```http
POST https://{project-id}.supabase.co/auth/v1/signup
Content-Type: application/json
apikey: {ANON_KEY}

{
  "email": "user@example.com",
  "password": "securePassword123",
  "options": {
    "data": {
      "full_name": "John Doe"
    }
  }
}
```

**Response 200:**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "created_at": "2024-01-15T10:30:00Z",
  "user_metadata": {
    "full_name": "John Doe"
  }
}
```

#### 2. Login

```http
POST https://{project-id}.supabase.co/auth/v1/token?grant_type=password
Content-Type: application/json
apikey: {ANON_KEY}

{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response 200:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "expires_in": 3600,
  "refresh_token": "abc123...",
  "user": {
    "id": "uuid",
    "email": "user@example.com"
  }
}
```

#### 3. Logout

```http
POST https://{project-id}.supabase.co/auth/v1/logout
Authorization: Bearer {access_token}
apikey: {ANON_KEY}
```

#### 4. Get Current Session

```http
GET https://{project-id}.supabase.co/auth/v1/user
Authorization: Bearer {access_token}
apikey: {ANON_KEY}
```

### การใช้งานใน Frontend (React)

```typescript
import { supabase } from '@/integrations/supabase/client';

// Sign Up
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'password123',
  options: {
    data: { full_name: 'John Doe' },
    emailRedirectTo: window.location.origin
  }
});

// Sign In
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password123'
});

// Sign Out
await supabase.auth.signOut();

// Get Session
const { data: { session } } = await supabase.auth.getSession();
```

### Email Verification (Supabase Mode)

- โดยค่าเริ่มต้น Supabase สามารถส่งอีเมลยืนยัน (email confirmation) ให้ผู้ใช้ได้อัตโนมัติ
- ในตัวอย่าง `signUp` ด้านบน มีการกำหนด `emailRedirectTo: window.location.origin` ซึ่งเป็น URL ปลายทางเมื่อผู้ใช้คลิกลิงก์ยืนยันอีเมล
- หลังจากที่ผู้ใช้คลิกลิงก์ยืนยันอีเมลแล้ว สถานะของผู้ใช้ใน Supabase จะถูกอัปเดตเป็น **email_confirmed**
- ฝั่ง Frontend สามารถตรวจสอบสถานะนี้ผ่าน `user.email_confirmed_at` หรือใช้ข้อมูลจาก Supabase SDK

---

## Mode 2: Custom API Mode (MSSQL/REST)

### การตั้งค่า

```env
# .env
VITE_USE_API=true
VITE_API_BASE_URL=https://your-api-domain.com
```

### Authentication Endpoints

```
Base URL: https://your-api-domain.com
```

#### 1. Check Admin Exists

ตรวจสอบว่ามี Admin อยู่ในระบบหรือไม่ (ใช้ก่อนแสดงหน้า Admin Setup)

```http
GET /api/admin/check
```

**Response 200:**
```json
{
  "adminExists": false
}
```

#### 2. Setup First Admin

สร้าง Admin คนแรก (ใช้ได้เฉพาะเมื่อยังไม่มี Admin ในระบบ)

```http
POST /api/admin/setup
Content-Type: application/json

{
  "email": "admin@example.com",
  "password": "securePassword123",
  "fullName": "System Administrator"
}
```

**Response 201:**
```json
{
  "userId": "uuid",
  "message": "Admin user created successfully"
}
```

**Response 403 (Admin Already Exists):**
```json
{
  "error": "Admin already exists",
  "code": "ADMIN_EXISTS"
}
```

#### 3. Register

```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123",
  "fullName": "John Doe"
}
```

**Response 201:**
```json
{
  "message": "Registration successful",
  "userId": "uuid"
}
```

#### 4. Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response 200:**
```json
{
  "session": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expires_in": 3600
  },
  "user": {
    "id": "uuid",
    "email": "user@example.com"
  }
}
```

#### 5. Logout

```http
POST /api/auth/logout
Authorization: Bearer {access_token}
```

**Response 200:**
```json
{
  "message": "Logout successful"
}
```

#### 6. Get Current Session

```http
GET /api/auth/session
Authorization: Bearer {access_token}
```

**Response 200:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com"
  }
}
```

### การใช้งานใน Frontend (React)

```typescript
import { authService } from '@/services/auth.service';

// Sign Up
const { error } = await authService.signUp('user@example.com', 'password123', 'John Doe');

// Sign In
const { session, error } = await authService.signIn('user@example.com', 'password123');

// Sign Out
await authService.signOut();

// Get Session
const { session } = await authService.getSession();
```

---

## Edge Function Authentication

### ภาพรวม

Edge Functions ที่ต้องการ Authentication:
- `get-invoice-requests` - ต้องมี access_token
- `get-pos-store-summary` - ต้องมี access_token

Edge Functions ที่ไม่ต้อง Authentication:
- `dbd-lookup` - Public API
- `rd-vat-lookup` - Public API

### Step 1: Login เพื่อรับ Access Token

```bash
curl -X POST "https://auncvqtbejdbmncumdvv.supabase.co/auth/v1/token?grant_type=password" \
  -H "apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF1bmN2cXRiZWpkYm1uY3VtZHZ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE2NDY5NjYsImV4cCI6MjA3NzIyMjk2Nn0.aS-xfnsoEfb0E4QIOD2tijD203O5sGp0eoKuiYfrvwQ" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "your-password"
  }'
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "expires_in": 3600,
  "refresh_token": "abc123...",
  "user": {
    "id": "uuid",
    "email": "user@example.com"
  }
}
```

### Step 2: เรียก Edge Function

```bash
curl -X GET "https://auncvqtbejdbmncumdvv.supabase.co/functions/v1/get-invoice-requests?pos_tax_id=0105556123456" \
  -H "Authorization: Bearer {access_token}" \
  -H "apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF1bmN2cXRiZWpkYm1uY3VtZHZ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE2NDY5NjYsImV4cCI6MjA3NzIyMjk2Nn0.aS-xfnsoEfb0E4QIOD2tijD203O5sGp0eoKuiYfrvwQ"
```

### Step 3: Refresh Token (เมื่อ Access Token หมดอายุ)

```bash
curl -X POST "https://auncvqtbejdbmncumdvv.supabase.co/auth/v1/token?grant_type=refresh_token" \
  -H "apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "refresh_token": "your-refresh-token"
  }'
```

### Token Lifecycle

| Token Type | Expiry | การใช้งาน |
|------------|--------|----------|
| Access Token | 1 ชั่วโมง (3600 วินาที) | ใช้ใน Authorization header |
| Refresh Token | 7 วัน | ใช้เพื่อขอ Access Token ใหม่ |

**หมายเหตุ:**
- หลังจาก Logout, access_token ยังใช้ได้จนกว่าจะหมดอายุ (Supabase ไม่มี server-side invalidation โดย default)
- ควรเก็บ Refresh Token อย่างปลอดภัยเพื่อใช้ต่ออายุ session

### ตัวอย่าง Implementation (React)

```typescript
import { supabase } from '@/integrations/supabase/client';

// เรียก Edge Function พร้อม Authentication
async function callEdgeFunction() {
  // ดึง session ปัจจุบัน
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    throw new Error('Not authenticated');
  }

  // เรียก Edge Function
  const { data, error } = await supabase.functions.invoke('get-invoice-requests', {
    headers: {
      Authorization: `Bearer ${session.access_token}`
    },
    body: {
      pos_tax_id: '0105556123456'
    }
  });

  if (error) throw error;
  return data;
}
```

---

## การเลือกใช้งาน Mode

### ใช้ Supabase Mode เมื่อ:
- ✅ ต้องการ Setup ง่าย ไม่ต้อง maintain backend
- ✅ ต้องการ Realtime features
- ✅ ต้องการ Row Level Security (RLS)
- ✅ มี Supabase project อยู่แล้ว

### ใช้ Custom API Mode เมื่อ:
- ✅ องค์กรมี MSSQL database อยู่แล้ว
- ✅ ต้องการ integrate กับระบบ ERP ที่มีอยู่
- ✅ มีข้อจำกัดด้านความปลอดภัยที่ต้องใช้ on-premise
- ✅ ต้องการ custom business logic ใน backend

---

## ตัวอย่าง Request/Response

### Admin Check + Setup Flow (Custom API Mode)

```bash
# Step 1: Check if admin exists
curl -X GET https://your-api.com/api/admin/check

# Response: {"adminExists": false}

# Step 2: Setup first admin
curl -X POST https://your-api.com/api/admin/setup \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Admin123!","fullName":"System Admin"}'

# Response: {"userId":"uuid","message":"Admin user created successfully"}

# Step 3: Verify email (click the link sent by email)
# During development, the verification URL is logged in the backend console, e.g.:
# http://localhost:3001/api/auth/verify-email?token=VERIFICATION_TOKEN

# Step 4: Login as admin
curl -X POST https://your-api.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Admin123!"}'

# Response: {"session":{"access_token":"..."}}
```

### User Role Management (Both Modes)

```bash
# Add role to user (requires admin access)
curl -X POST https://your-api.com/api/users/{userId}/roles \
  -H "Authorization: Bearer {admin_token}" \
  -H "Content-Type: application/json" \
  -d '{"role":"store_owner","posTaxId":"0123456789012"}'

# Remove role from user
curl -X DELETE https://your-api.com/api/users/{userId}/roles \
  -H "Authorization: Bearer {admin_token}" \
  -H "Content-Type: application/json" \
  -d '{"role":"store_owner"}'
```

### Edge Function Calls

```bash
# Get invoice requests (requires authentication)
curl -X GET "https://auncvqtbejdbmncumdvv.supabase.co/functions/v1/get-invoice-requests?pos_tax_id=0105556123456&status=pending" \
  -H "Authorization: Bearer {access_token}" \
  -H "apikey: {anon_key}"

# DBD Lookup (no authentication required)
curl -X POST "https://auncvqtbejdbmncumdvv.supabase.co/functions/v1/dbd-lookup" \
  -H "Content-Type: application/json" \
  -d '{"juristicId": "0105556123456"}'

# RD VAT Lookup (no authentication required)
curl -X POST "https://auncvqtbejdbmncumdvv.supabase.co/functions/v1/rd-vat-lookup" \
  -H "Content-Type: application/json" \
  -d '{"taxId": "0105556123456", "branchNumber": "00000"}'
```

---

## การจัดการ Session

### Token Storage

| Storage | ใช้กับ | ความปลอดภัย |
|---------|--------|-------------|
| Memory (State) | SPA | สูงที่สุด (หายเมื่อ refresh) |
| localStorage | Persistent session | ปานกลาง |
| httpOnly Cookie | Server-side | สูง |

### Token Refresh

**Supabase Mode:**
- Supabase SDK จัดการ token refresh อัตโนมัติ

**Custom API Mode:**
- ควร implement refresh token endpoint
- ตรวจสอบ token expiry ก่อนทำ API calls

```typescript
// Example: Token refresh logic
const checkAndRefreshToken = async () => {
  const session = await authService.getSession();
  if (!session || isTokenExpired(session.access_token)) {
    await authService.refreshToken();
  }
};
```

---

## Error Handling

### Common Auth Errors

| Error Code | Description | Solution |
|------------|-------------|----------|
| `INVALID_CREDENTIALS` | Email หรือ password ไม่ถูกต้อง | ตรวจสอบข้อมูล |
| `EMAIL_EXISTS` | Email นี้ลงทะเบียนแล้ว | ใช้ email อื่น หรือ login |
| `TOKEN_EXPIRED` | Token หมดอายุ | Refresh token หรือ login ใหม่ |
| `UNAUTHORIZED` | ไม่มีสิทธิ์เข้าถึง | ตรวจสอบ role ของ user |
| `ADMIN_EXISTS` | มี Admin อยู่แล้ว | ไม่สามารถ setup admin ใหม่ได้ |

### Error Response Format (ตาม Naming Standard v1.2)

ทุกรูปแบบ error ใน REST API ควรใช้โครงสร้างตาม RFC7807 + `errors` field:

```json
{
  "type": "https://example.com/errors/invalid-parameter",
  "title": "Invalid parameter",
  "status": 400,
  "detail": "email must be a valid email address",
  "instance": "/api/auth/register",
  "errors": {
    "email": [
      "must be a valid email address"
    ]
  }
}
```

---

## Security Best Practices

1. **ใช้ HTTPS เสมอ** - ไม่ส่ง credentials ผ่าน HTTP
2. **Hash passwords** - ใช้ bcrypt หรือ argon2 (backend)
3. **JWT expiry** - ตั้ง expiry time ให้สั้น (1-4 ชั่วโมง)
4. **Rate limiting** - ป้องกัน brute force attacks
5. **Input validation** - Validate email/password format
6. **Secure storage** - เก็บ tokens อย่างปลอดภัย

---

## อ้างอิง (References)

- [Supabase Auth Documentation](https://supabase.com/docs/guides/auth)
- [JWT Best Practices](https://auth0.com/blog/jwt-security-best-practices/)
- [OWASP Authentication Cheatsheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- API Spec: `docs/api-spec.yaml`
- Integration Guide: `docs/API-INTEGRATION.md`
