# คู่มือการทดสอบ – ระบบขอใบกำกับภาษี / e-VAT Refund for Tourist

รวบรวมขั้นตอนการทดสอบบนเครื่อง (Local) และเกณฑ์ก่อนส่งมอบ (Pre-Delivery) สำหรับระบบที่ใช้ **Express + MSSQL** เท่านั้น

**เวอร์ชัน:** 1.2  
**อัปเดต:** 2026-02-01

---

## สารบัญ

1. [ภาพรวม](#1-ภาพรวม)
2. [การทดสอบบนเครื่อง (Local)](#2-การทดสอบบนเครื่อง-local)
3. [ชุดส่ง Tester (Delivery Package)](#3-ชุดส่ง-tester-delivery-package)
4. [ระดับการตรวจสอบ (Level 1–3)](#4-ระดับการตรวจสอบ-level-13)
5. [Checklist ก่อนส่งมอบ](#5-checklist-ก่อนส่งมอบ)
6. [คำศัพท์สถานะงาน](#6-คำศัพท์สถานะงาน)
7. [เอกสารที่เกี่ยวข้อง](#7-เอกสารที่เกี่ยวข้อง)

---

## 1. ภาพรวม

- ระบบใช้ **Backend Express + MSSQL** เท่านั้น (ไม่มี Supabase / Edge Functions)
- Frontend เรียก REST API ที่ Backend; ข้อมูลเก็บใน MSSQL
- **ชุดส่ง Tester (ไม่ส่ง source):** Backend เป็น bundle `dist/app.js` + `migrations/*.sql` + `scripts/run-migrate.js` — ไม่ต้องรัน `npm install` และไม่ใช้ `npm run dev` (ใช้ `npm start` เท่านั้น) — ดูรายละเอียดใน `docs/INSTALL-TESTER-VS-SOURCE.md`

---

## 2. การทดสอบบนเครื่อง (Local)

### 2.1 สิ่งที่ต้องมี

- **SQL Server** (Express หรือรุ่นอื่น) — เปิดพอร์ต 1433 หรือใช้ Named Instance
- **Node.js** 18 ขึ้นไป

### 2.2 เตรียมฐานข้อมูล

1. เปิด **SQL Server Management Studio** หรือ **Azure Data Studio**
2. สร้างฐานข้อมูล (ถ้ายังไม่มี):

```sql
CREATE DATABASE tax_invoice_db;
GO
```

### 2.3 ติดตั้งและรัน Backend

**กรณีมี source code (โหมดพัฒนา):**

| ขั้นตอน | คำสั่ง |
|--------|--------|
| ไปที่ backend | `cd backend` |
| ติดตั้ง dependencies | `npm install` |
| สร้าง .env | `copy .env.example .env` แล้วแก้ค่า DB, JWT_SECRET ฯลฯ |
| รัน migration | `npm run migrate` |
| รัน Backend | `npm run dev` (หรือ `npm start`) |

**กรณีชุดส่ง Production/Tester (ไม่มี source):**

| ขั้นตอน | คำสั่ง |
|--------|--------|
| แตก ZIP ไปยังโฟลเดอร์ backend | — |
| ติดตั้ง dependencies | `npm ci` (ZIP ไม่รวม node_modules) |
| สร้าง .env | `copy .env.example .env` แล้วแก้ค่า |
| รัน migration | `npm run migrate` (หรือ `node scripts/run-migrate.js`) |
| รัน Backend | `npm start` (รัน `node dist/app.js`) |

- **ชุด Production deploy:** ต้องรัน `npm ci` หลังแตก ZIP (ไม่รวม node_modules)
- **ไม่ใช้ `npm run dev`**

### 2.4 ทดสอบ Backend

- เปิดเบราว์เซอร์หรือใช้ curl: `GET http://localhost:3001/health`  
- คาดว่าได้: `{"status":"ok","timestamp":"..."}`

### 2.5 สร้าง Admin คนแรก (ครั้งแรกเท่านั้น)

```powershell
# ตัวอย่าง (แก้ email/password ตามต้องการ)
curl -X POST http://localhost:3001/api/admin/setup -H "Content-Type: application/json" -d "{\"email\":\"admin@test.com\",\"password\":\"Admin123!\",\"fullName\":\"Admin\"}"
```

หรือใช้ Postman: **POST** `http://localhost:3001/api/admin/setup`  
Body (JSON): `{ "email": "admin@test.com", "password": "Admin123!", "fullName": "Admin" }`

### 2.6 ติดตั้งและรัน Frontend (ทดสอบทั้งระบบ)

| ขั้นตอน | คำสั่ง |
|--------|--------|
| ไปที่ frontend | `cd frontend` |
| ติดตั้ง dependencies | `npm install` |
| สร้าง .env | ใส่ `VITE_API_BASE_URL=http://localhost:3001` |
| รัน Frontend | `npm run dev` |

จากนั้นเปิด `http://localhost:8080` (หรือพอร์ตที่แสดง) → ไปที่ `/auth` เพื่อล็อกอินด้วยบัญชี Admin ที่สร้างไว้

### 2.7 แก้ปัญหาเบื้องต้น

- **Backend เชื่อมต่อ DB ไม่ได้:** ตรวจ `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` ใน `.env`; ถ้าใช้ Named Instance เช่น SQLEXPRESS ให้ใช้ `DB_HOST=localhost\SQLEXPRESS` ตามที่เหมาะสม
- **Migration error (เช่น Invalid column name):** ตรวจว่าใช้ไฟล์ migration ล่าสุด; หรือลบ DB แล้วสร้างใหม่แล้วรัน migration ใหม่
- **Frontend เรียก API ไม่ได้:** ตรวจว่า Backend รันที่พอร์ตที่ตรงกับ `VITE_API_BASE_URL` และ CORS อนุญาต origin ของ Frontend

รายละเอียดเพิ่ม: `docs/LOCAL-TESTING-GUIDE.md`

---

## 3. ชุดส่ง Tester (Delivery Package)

### 3.1 สร้าง Delivery Package (ไม่ส่ง source code)

```powershell
cd scripts
.\create-delivery-package.ps1
```

หรือระบุเวอร์ชัน:

```powershell
.\create-delivery-package.ps1 -Version "1.0.0"
```

### 3.2 ผลลัพธ์

โฟลเดอร์: `delivery-package/tax-invoice-v1.0.0-YYYYMMDD-HHMMSS/`

ภายในมี:
- `tax-invoice-frontend-v1.0.0-YYYYMMDD-HHMMSS.zip`
- `tax-invoice-backend-v1.0.0-YYYYMMDD-HHMMSS.zip`
- `USER-MANUAL.md`, `TESTING-GUIDE.md`, `INSTALLATION-GUIDE.md`
- `INSTALLATION-GUIDE-IIS-MSSQL.md`, `QUICK-START.md`, `BINARY-PREPARATION-GUIDE-TH.md`
- `CHANGELOG.md`, `mssql-schema.sql`, `NOTIFY-SETTINGS.md`, `AUTH-PROVIDER-CONFIG.md`
- `api-spec.yaml`, `migrations/` (001–009), `README.md`, `DELIVERY-CHECKLIST.md`

### 3.3 สิ่งที่ห้ามใส่ใน ZIP (Tester ไม่ได้รับ)

| รายการ | Frontend | Backend |
|--------|----------|---------|
| `src/` | ห้าม | ห้าม |
| `node_modules/` | ห้าม | ห้าม |
| `.git/` | ห้าม | ห้าม |
| `package.json` | ห้าม | อนุญาต (สำหรับ npm ci) |
| `vite.config.*` | ห้าม | — |
| `.env` | ห้าม | ห้าม |

### 3.4 สำหรับ Tester (ผู้รับชุดทดสอบ)

**Backend:**
1. แตก ZIP
2. รัน `npm ci` (ติดตั้ง dependencies)
3. copy `.env.example` เป็น `.env` แล้วแก้ค่า
4. รัน `npm run migrate`
5. รัน `npm start`

**Frontend:**
- แตก ZIP แล้วใช้โฟลเดอร์เป็น document root ของเว็บเซิร์ฟเวอร์ (IIS/Nginx ฯลฯ)
- มี `web.config` สำหรับ SPA (IIS URL Rewrite)

---

## 4. ระดับการตรวจสอบ (Level 1–3)

### 4.1 Level 1: Code Verification

**เมื่อไหร่:** ทุกครั้งที่มีการแก้ไขโค้ด

| รายการ | เกณฑ์ผ่าน |
|--------|-----------|
| Frontend build | `npm run build` (ที่ root หรือ frontend) ผ่าน ไม่มี type errors |
| ESLint | ไม่มี errors (warnings อนุญาต) |
| Backend (มี source) | `cd backend && npm run dev` start ได้โดยไม่มี error |

เมื่อผ่าน Level 1 → ใช้คำว่า **「Code เขียนเสร็จ」**

---

### 4.2 Level 2: Runtime Verification

**เมื่อไหร่:** ก่อนใช้คำว่า 「พร้อมให้ทดสอบ」

| รายการ | วิธีตรวจ | เกณฑ์ผ่าน |
|--------|----------|-----------|
| Console | DevTools → Console | ไม่มี error แดงระหว่าง flow หลัก |
| Network | DevTools → Network | REST API ตอบ 2xx เมื่อ success ไม่มี CORS error |
| Loading/Empty | ทดสอบกรณีไม่มีข้อมูล / กำลังโหลด | UI แสดงข้อความหรือ skeleton ที่เหมาะสม |

**Flow ที่ต้องทดสอบขั้นต่ำ:**

- เปิดหน้า `/` → เลือก **ขอใบกำกับภาษีเต็มรูป** หรือ **e-VAT Refund for Tourist** → กรอกขั้นที่ 1 (ข้อมูลใบกำกับอย่างย่อ) → ตรวจสอบและดำเนินการต่อ
- หน้า `/auth` → ล็อกอิน / สมัครสมาชิก
- หน้า `/admin` → ดู Dashboard, รายการคำขอ (ใบกำกับ / e-VRT)

เมื่อผ่าน Level 1+2 → ใช้คำว่า **「พร้อมให้ทดสอบ」**

---

### 4.3 Level 2.5: Integration & UX Verification

**เมื่อไหร่:** ก่อนใช้คำว่า 「ส่งมอบได้」

1. **Flow QR → คำขอใบกำกับ (Full Tax Invoice)**  
   - กรอก Step1 ใบกำกับอย่างย่อ → Step2 ข้อมูลผู้ซื้อ (บุคคลธรรมดา/นิติบุคคล) → Step3 ตรวจสอบ → ยืนยันและบันทึก  
   - ตรวจ: ที่อยู่แบบ cascade (จังหวัด → อำเภอ → ตำบล → รหัสไปรษณีย์) และ validation บังคับกรอก

2. **Flow e-VAT Refund for Tourist**  
   - Step1 ใบกำกับอย่างย่อ → Step2 ข้อมูลนักท่องเที่ยว (Passport, ประเทศ, วันเข้า-ออก ฯลฯ) → Step3 รายการสินค้า → Step4 ตรวจสอบและส่งคำขอ  
   - ตรวจ: วันเข้าไทยไม่เป็นวันในอนาคต และไม่เกินวันออกไทย

3. **Multi-language (TH/EN/ZH/LO/MY)**  
   - เปลี่ยนภาษาทั้ง 5 ภาษา ตรวจว่าข้อความหลักและ layout ไม่พัง

4. **Auth & Roles**  
   - สมัครผู้ใช้ใหม่ → (ถ้าตั้ง SMTP) ตรวจลิงก์ verify email ใน backend log หรืออีเมล  
   - อนุมัติผู้ใช้จาก Admin → ผู้ถูกอนุมัติล็อกอินได้  
   - ผู้จัดการร้านเห็นเฉพาะร้านของตนเอง; ผู้ดูแลระบบเห็นทุกร้าน  
   - ลืมรหัสผ่าน: ใช้ลิงก์「ลืมรหัสผ่าน?」→ กรอกอีเมล → รับลิงก์ตั้งรหัสผ่านใหม่ (ต้องตั้ง SMTP และ FRONTEND_BASE_URL)

5. **การสแกน QR ซ้ำ**  
   - หลังส่งคำขอแล้ว สแกน QR (หรือเปิดลิงก์) อีกครั้ง → ระบบแสดง「กำลังดำเนินการ」หรือลิงก์ดาวน์โหลดเอกสาร (ถ้ามีการอัปโหลดเอกสารแล้ว)

---

### 4.4 Level 3: Data & Contract Verification

**เมื่อไหร่:** เมื่อเปลี่ยน schema หรือ API

| รายการ | วิธีตรวจ | เกณฑ์ผ่าน |
|--------|----------|-----------|
| Database (MSSQL) | Query ผ่าน SSMS / Azure Data Studio | โครงสร้างตรง `docs/mssql-schema.sql` และ migrations |
| Data mapping | เทียบ DB column ↔ JSON | snake_case ใน DB → camelCase ใน API/ฟรอนต์ |
| API Contract | เทียบกับ `docs/api-spec.yaml` | path, request/response, envelope ตรง spec |
| RFC7807 | ยิง request ที่ทำให้ error | โครงสร้าง Problem Details (type, title, status, detail, instance, errors?) ถูกต้อง |

เมื่อผ่าน Level 1+2+2.5+3 → ใช้คำว่า **「ส่งมอบได้」**

---

## 5. Checklist ก่อนส่งมอบ

ต้องผ่านทุกข้อก่อนประกาศ **「ส่งมอบได้」**:

### 1) Code & Build

- [ ] `npm run build` (frontend) ผ่าน
- [ ] Backend start ได้ (`npm run dev` หรือ `npm start`) โดยไม่มี error
- [ ] ไม่มี ESLint errors สำคัญ
- [ ] โครงสร้างและชื่อ field ตรงตาม `docs/NAMING-STANDARD.md` (ถ้ามี)

### 2) Runtime & UX

- [ ] Flow ขอใบกำกับภาษีเต็มรูป / e-VRT จนจบได้ โดยไม่มี error ใน Console
- [ ] หน้า `/auth` และ `/admin` โหลดและใช้งานได้ปกติ
- [ ] Multi-language TH/EN/ZH/LO/MY สลับแล้ว UI ไม่พัง
- [ ] ที่อยู่แบบ cascade และ validation ทำงานถูกต้อง
- [ ] วันเข้าไทย (e-VRT) ไม่เป็นวันในอนาคต และไม่เกินวันออกไทย

### 3) Roles & Auth

- [ ] สมัครผู้ใช้ใหม่ → (ถ้าตั้ง SMTP) ยืนยันอีเมลได้
- [ ] อนุมัติผู้ใช้จาก Admin → ผู้ถูกอนุมัติล็อกอินได้
- [ ] ผู้จัดการร้านเห็นเฉพาะร้านของตนเอง; ผู้ดูแลระบบเห็นทุกร้าน
- [ ] ลืมรหัสผ่าน: กรอกอีเมล → รับลิงก์ → ตั้งรหัสผ่านใหม่ได้ (เมื่อตั้ง SMTP และ FRONTEND_BASE_URL)

### 4) Data & Contract

- [ ] REST API ตรงตาม `docs/api-spec.yaml` (path, fields, response envelope)
- [ ] Error เป็นรูปแบบ RFC7807
- [ ] โครงสร้าง MSSQL ตรงกับ `docs/mssql-schema.sql` และ migrations

**สถานะสุดท้าย:** ✅ ส่งมอบได้

---

## 6. คำศัพท์สถานะงาน

| คำที่ใช้ | ความหมาย | ผ่าน Level |
|----------|----------|------------|
| **Code เขียนเสร็จ** | เขียนโค้ดและ build ผ่านแล้ว | Level 1 |
| **พร้อมให้ทดสอบ** | พร้อมให้ User/QA ทดสอบบน UI | Level 1+2 |
| **ส่งมอบได้** | ผ่านทุก Level + Checklist ก่อนส่งมอบ | Level 1+2+2.5+3 |

---

## 7. เอกสารที่เกี่ยวข้อง

- **คู่มือผู้ใช้งาน:** `docs/USER-MANUAL.md`
- **Flow การยืนยันตัวตน/สิทธิ์:** `docs/AUTH-FLOW.md`
- **ทดสอบบนเครื่อง (รายละเอียด):** `docs/LOCAL-TESTING-GUIDE.md`
- **ชุดส่ง Tester vs ส่ง source:** `docs/INSTALL-TESTER-VS-SOURCE.md`
- **สร้าง Production Deploy Package:** `scripts/create-production-deploy.ps1` → `deploy/DEPLOY-README.md`
- **เกณฑ์ QA แบบเต็ม (Protocol):** `docs/QA-PROTOCOL.md`
- **API Spec:** `docs/api-spec.yaml`
