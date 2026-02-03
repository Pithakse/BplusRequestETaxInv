## Bplus e-Tax Invoice Request System

ระบบขอใบกำกับภาษีอิเล็กทรอนิกส์ (e-Tax Invoice) แบบ Full Stack  
ใช้ **Express + MSSQL** เป็น Web Service และฐานข้อมูล (ไม่มี Edge / Supabase ในโหมดใช้งานปกติ)

---

## 📁 Project Structure

```
BplusRequestETaxInv/
├── frontend/          # Frontend Application (React + TypeScript)
│   ├── src/          # Source code
│   ├── public/       # Static assets
│   └── package.json  # Frontend dependencies
│
├── backend/          # Backend API (Express + MSSQL)
│   ├── src/          # Source code
│   └── package.json  # Backend dependencies
│
├── scripts/          # Build scripts for binary packaging
│   ├── build-frontend-binary.ps1
│   ├── build-backend-binary.ps1
│   └── build-all-binaries.ps1
│
└── docs/             # Documentation
    ├── api-spec.yaml
    ├── BINARY-DELIVERY-GUIDE.md
    └── ...
```

---

## Tech stack

- **Frontend** (`frontend/`)
  - Vite + React 18 + TypeScript
  - Tailwind CSS + shadcn-ui (Radix UI)
  - React Router, React Query
- **Backend** (`backend/`)
  - Node.js + Express
  - MSSQL (`mssql` driver)
- **Integrations**
  - External services: RD VAT, DBD, LINE LIFF
  - (Supabase เป็นโหมดเก่า ใช้ได้เมื่อตั้ง VITE_USE_SUPABASE='true')

---

## Feature-based structure (logical)

โครงสร้างจริงยังใช้โฟลเดอร์ `pages`, `components`, `services` อยู่  
แต่เรานิยาม **feature/domain** ชัดเจนผ่าน `src/features/*` เพื่อให้ทีมเข้าใจขอบเขตและความรับผิดชอบของไฟล์แต่ละชุด

- **Auth (`src/features/auth`)**
  - `AuthPage` (หน้า `/auth`)
  - Auth context (`AuthContext`) และ auth service
- **Invoice (`src/features/invoice`)**
  - Flow สร้างคำขอใบกำกับภาษี / Short Invoice
  - Invoice preview + PDF
  - Helpers สำหรับ format/export ข้อมูลใบกำกับภาษี
- **Admin (`src/features/admin`)**
  - Admin dashboard, รายละเอียดใบกำกับ, แก้ไข items/summary
  - จัดการร้านค้า (POS store), จัดการ user/role
- **Public (`src/features/public`)**
  - Landing page (`/`)
  - Terms of Service, Privacy Notice
  - API Docs page

รายละเอียด mapping ระหว่างไฟล์จริงกับ feature ดูเพิ่มได้ใน `src/features/README.md`.

---

## โหมดการเชื่อมต่อ (Express + MSSQL)

ระบบใช้ **Express + MSSQL** เป็น Web Service และฐานข้อมูลเท่านั้น (ไม่มี Edge / Supabase ในโหมดปกติ)

- **Backend**: โฟลเดอร์ `backend/` — Express API + MSSQL
- **Frontend**: เรียก Web Service ผ่าน **`VITE_API_BASE_URL`** (กำหนดได้ใน `.env`)

### กำหนด URL ของ Web Service (Frontend)

ไฟล์หลัก: `frontend/.env`

- **`VITE_API_BASE_URL`** — URL ของ Backend (Express)
  - ไม่ตั้ง → ใช้ค่าเริ่มต้น `http://localhost:3001`
  - ตัวอย่าง: `http://localhost:3001` (พัฒนา), `http://192.168.1.100:3001` (เครื่องอื่น), `https://api.yourdomain.com` (Production)

ดูรายละเอียดใน `docs/FRONTEND-API-URL-CONFIG.md` และ `docs/EXPRESS-MSSQL-ONLY.md`

### รัน Backend (Express + MSSQL)

1. ตั้งค่า MSSQL ตาม `backend/README.md` และ `.env` ใน `backend/`
2. รัน backend:

```sh
cd backend
npm install
npm run migrate
npm run dev   # หรือ npm start
```

Backend รันที่ port ตาม `PORT` ใน `.env` (เช่น 3001)

### รัน Frontend

1. ตั้งค่า `VITE_API_BASE_URL` ใน `frontend/.env` ให้ชี้ไปที่ Backend
2. รัน frontend:

```sh
cd frontend
npm install
npm run dev
```

Frontend จะเรียก API ไปที่ URL ที่กำหนด

---

## การรันโปรเจกต์แบบรวม (dev)

1. **ติดตั้ง dependencies ทั้งหมด**

```sh
# Frontend
cd frontend
npm install
cd ..

# Backend
cd backend
npm install
cd ..
```

2. **รัน backend (ถ้าใช้โหมด API/MSSQL)**

```sh
cd backend
npm run dev
# Backend runs on http://localhost:3001
```

3. **รัน frontend**

```sh
cd frontend
npm run dev
# Frontend runs on http://localhost:8080
```

---

## โครงสร้างที่สำคัญ

### Frontend (`frontend/`)

- `frontend/src/features/*` – logical feature groups (auth, invoice, admin, public)
- `frontend/src/pages/*` – React pages ที่ผูกกับ route จริง
- `frontend/src/components/*` – UI components และ flow steps
- `frontend/src/services/*` – business services เรียกผ่าน `dataAdapter`
- `frontend/src/adapters/*` – implementation ของ `IDataAdapter` (Supabase / API)
- `frontend/src/lib/api-config.ts` – จุดเลือกโหมด backend

### Backend (`backend/`)

- `backend/src/routes/*` – API route handlers
- `backend/src/middleware/*` – Authentication & validation
- `backend/src/config/*` – Database configuration
- `backend/src/migrations/*` – SQL migration scripts

### Other

- `backend/src/migrations/*` – SQL migrations (001–008); รันด้วย `npm run migrate` จากโฟลเดอร์ backend
- `backend/scripts/run-daily-notify.js` – Daily notify job (LINE/Email/SMS); รันด้วย `npm run daily-notify`
- `scripts/*` – Build & deploy scripts (PowerShell)
- `docs/*` – Documentation (API spec, schema, guides)

**คู่มือสำคัญ:**  
- `docs/DATABASE-SCHEMA.md` – Schema MSSQL และ Migrations  
- `docs/MIGRATION-AND-SCRIPTS.md` – รายการ scripts, วิธีลบของเดิมเพื่อทดสอบใหม่ (Fresh DB)  
- `docs/api-spec.yaml` – OpenAPI 3.0  
- `docs/EXTERNAL-API-GUIDE.md` – การตั้งค่า DBD, RD, LINE, SMTP, SMS Web Hook

---

## 📦 Binary Delivery

สำหรับการส่งมอบ Binary Packages แยก Frontend และ Backend:

### Build Binary Packages

```powershell
cd scripts
.\build-all-binaries.ps1
```

Output จะอยู่ที่:
- `delivery/frontend-binary/` - Frontend static files
- `delivery/backend-binary/` - Backend source + dependencies

ดูรายละเอียดเพิ่มเติมใน `docs/BINARY-DELIVERY-GUIDE.md`

