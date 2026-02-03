# คู่มือทดสอบบนเครื่องนี้ (Local Testing Guide)

คู่มือนี้เน้น **การรัน Backend และ Frontend บนเครื่อง** เมื่อมี source code (โหมดพัฒนา)  
ถ้าคุณใช้ **ชุดส่ง Tester (ไม่ส่ง source)** — ไม่ต้องรัน `npm install` ที่ Backend และใช้ `npm start` (รัน `node dist/app.js`) เท่านั้น; รัน migration ผ่าน `node scripts/run-migrate.js` — ดูรายละเอียดใน `docs/INSTALL-TESTER-VS-SOURCE.md`  
สำหรับ **เกณฑ์การทดสอบและ Checklist ก่อนส่งมอบ** ดู `docs/TESTING-GUIDE.md`

## สิ่งที่ติดตั้งแล้ว

- **SQL Server Express 2022** (หรือรุ่นอื่น)
- **Node.js**

---

## ลำดับการรันที่ถูกต้อง (สำคัญ)

เมื่อทดสอบทั้งระบบบนเครื่อง ต้องรัน **Backend ก่อน** แล้วจึงรัน **Frontend**:

1. **Terminal 1:** `cd backend` → ตั้งค่า `.env` → `npm run migrate` (ครั้งแรก) → `npm run dev`
2. **Terminal 2:** `cd frontend` → `npm run dev`
3. เปิดเบราว์เซอร์ที่ **http://localhost:5173** (หรือพอร์ตที่ Vite แสดง)

**ถ้ารันเฉพาะ Frontend โดย Backend ไม่รัน:**

- หน้าแรก (/) โหลดได้ แต่เมื่อกดปุ่ม **Admin** (บนขวา) ระบบจะพยายามตรวจสอบ session กับ Backend
- ถ้า Backend ไม่รัน จะเกิด **"Fail to fetch"** และระบบจะแสดง **หน้า Login (/auth)** (ไม่เข้าไปหน้า Admin โดยไม่มี session)
- ถ้าคุณเคยล็อกอินมาก่อน (มี session ในหน่วยความจำ) และ Backend หยุดรัน ระบบจะเคลียร์ session เมื่อตรวจสอบไม่ผ่าน แล้วส่งไปหน้า Login

**สรุป:** เพื่อให้ flow Admin/Login ทำงานถูกต้อง ต้อง **รัน Backend ที่พอร์ต 3001** ก่อน แล้วจึงเปิด Frontend และทดสอบ

---

## 1. เตรียม SQL Server Express 2022

### 1.1 สร้างฐานข้อมูล

1. เปิด **SQL Server Management Studio (SSMS)** หรือ **Azure Data Studio**
2. เชื่อมต่อด้วย **Windows Authentication** หรือ **SQL Server Authentication** (เช่น user `sa`)
3. สร้างฐานข้อมูลใหม่:

```sql
CREATE DATABASE tax_invoice_db;
GO
```

### 1.2 ตรวจสอบการเชื่อมต่อ

- **Server name:** `localhost` หรือ `.\SQLEXPRESS` (ถ้าใช้ named instance)
- **Port:** 1433 (default)
- ถ้าใช้ **Named Instance** (เช่น `SQLEXPRESS`) ให้ใช้ `localhost\SQLEXPRESS` หรือ `.\SQLEXPRESS`

### 1.3 เปิด TCP/IP (ถ้าเชื่อมต่อไม่ได้)

1. เปิด **SQL Server Configuration Manager**
2. **SQL Server Network Configuration** → **Protocols for SQLEXPRESS**
3. เปิด **TCP/IP** → คลิกขวา **Enable**
4. Double-click **TCP/IP** → แท็บ **IP Addresses** → ดู **TCP Port** (มักเป็น 1433 หรือ dynamic)
5. Restart บริการ **SQL Server (SQLEXPRESS)**

---

## 2. ติดตั้งและรัน Backend

### 2.1 ไปที่โฟลเดอร์ backend

```powershell
cd backend
```

### 2.2 ติดตั้ง dependencies

```powershell
npm install
```

### 2.3 สร้างไฟล์ .env

```powershell
copy .env.example .env
```

แก้ไข `.env` ให้ตรงกับเครื่องคุณ:

```env
PORT=3001
NODE_ENV=development

# ถ้าใช้ default instance (port 1433)
DB_HOST=localhost
DB_PORT=1433
DB_USER=sa
DB_PASSWORD=รหัสผ่าน_sa_ของคุณ
DB_NAME=tax_invoice_db

# ถ้าใช้ Named Instance (SQLEXPRESS) บางทีไม่ต้องใส่ port
# DB_HOST=localhost\SQLEXPRESS
# DB_PORT=1433

JWT_SECRET=your-super-secret-jwt-key-for-testing
JWT_EXPIRES_IN=7d
ADMIN_SETUP_KEY=test-setup-key
```

**หมายเหตุ:** ถ้าใช้ **Named Instance** เช่น `.\SQLEXPRESS` ให้ใส่ `DB_HOST=localhost\\SQLEXPRESS` (escape backslash ใน .env อาจเป็น `localhost\SQLEXPRESS` แล้วแต่ตัวอ่าน .env)

### 2.4 รัน Migration

```powershell
npm run migrate
```

ถ้าสำเร็จจะเห็นข้อความประมาณ:

```
Starting database migrations...
Running migration: 001_initial_schema.sql
Completed: 001_initial_schema.sql
...
All migrations completed successfully!
```

ถ้า Error **Invalid column name 'approved_at'**:
- ตรวจสอบว่าใช้ไฟล์ migration ล่าสุดที่มีการแยก batch ด้วย `GO` แล้ว
- หรือลบฐานข้อมูลแล้วสร้างใหม่ แล้วรัน `npm run migrate` อีกครั้ง

### 2.5 สตาร์ท Backend

```powershell
npm run dev
```

หรือ production:

```powershell
npm start
```

ถ้าสำเร็จจะเห็นประมาณ:

```
Database connection established
Server running on port 3001
```

### 2.6 ทดสอบ Backend

เปิด browser หรือใช้ curl:

```powershell
curl http://localhost:3001/health
```

ควรได้: `{"status":"ok","timestamp":"..."}`

### 2.7 สร้าง Admin คนแรก (ครั้งแรกเท่านั้น)

```powershell
curl -X POST http://localhost:3001/api/admin/setup -H "Content-Type: application/json" -d "{\"email\":\"admin@test.com\",\"password\":\"Admin123!\",\"fullName\":\"Admin\"}"
```

หรือใช้ Postman: **POST** `http://localhost:3001/api/admin/setup`  
Body (JSON):

```json
{
  "email": "admin@test.com",
  "password": "Admin123!",
  "fullName": "Admin"
}
```

---

## 3. ติดตั้งและรัน Frontend (ถ้าต้องการทดสอบทั้งระบบ)

### 3.1 ไปที่โฟลเดอร์ frontend

```powershell
cd frontend
```

### 3.2 ติดตั้ง dependencies

```powershell
npm install
```

### 3.3 สร้างไฟล์ .env

```powershell
copy .env.example .env
```

แก้ไข `.env` (กำหนด URL ของ Web Service):

```env
VITE_API_BASE_URL=http://localhost:3001
```

ไม่ต้องตั้ง `VITE_USE_SUPABASE` — ระบบใช้ Express + MSSQL เท่านั้น

### 3.4 สตาร์ท Frontend

```powershell
npm run dev
```

Frontend จะรันที่ `http://localhost:8080` (หรือ port ที่แสดงใน terminal)

### 3.5 ทดสอบบน Browser

1. เปิด `http://localhost:8080`
2. ไปที่ **/auth** เพื่อ Login
3. ใช้ email / password ของ admin ที่สร้างไว้

---

## 4. สรุปคำสั่งทดสอบ (บนเครื่องนี้)

| ขั้นตอน | คำสั่ง |
|--------|--------|
| สร้าง DB | ใน SSMS: `CREATE DATABASE tax_invoice_db;` |
| Backend: ติดตั้ง | `cd backend` → `npm install` |
| Backend: config | `copy .env.example .env` แล้วแก้ `.env` |
| Backend: migration | `npm run migrate` |
| Backend: รัน | `npm run dev` |
| ทดสอบ Backend | `curl http://localhost:3001/health` |
| สร้าง Admin | `POST /api/admin/setup` (ตามด้านบน) |
| Frontend: ติดตั้ง | `cd frontend` → `npm install` |
| Frontend: config | ใส่ `VITE_API_BASE_URL=http://localhost:3001` ใน `.env` (เรียก Web Service จาก localhost) |
| Frontend: รัน | `npm run dev` |
| ทดสอบ Frontend | เปิด `http://localhost:8080` |

---

## 5. แก้ปัญหาเบื้องต้น

### Backend เชื่อมต่อ DB ไม่ได้

- ตรวจสอบ `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` ใน `.env`
- ถ้าใช้ instance ชื่อ `SQLEXPRESS`: ลอง `DB_HOST=localhost\\SQLEXPRESS` หรือ `.\SQLEXPRESS`
- ตรวจสอบว่า SQL Server Browser และ SQL Server (SQLEXPRESS) กำลังรัน
- ตรวจสอบ Firewall ว่าเปิด port 1433 (หรือ port ที่ใช้)

### Migration Error: Invalid column name 'approved_at'

- ให้ใช้ migration ฉบับที่แยก batch ด้วย `GO` แล้ว (ตามที่แก้ใน repo)
- ถ้ายัง error: ลบฐานข้อมูล `tax_invoice_db` แล้วสร้างใหม่ จากนั้นรัน `npm run migrate` ใหม่

### Frontend เรียก API ไม่ได้

- ตรวจสอบว่า Backend รันที่ port 3001 และ Frontend ตั้ง `VITE_API_BASE_URL=http://localhost:3001` ใน `.env`
- ตรวจสอบ CORS ใน Backend (ปกติ development อนุญาต `*` อยู่แล้ว)

---

**Last Updated:** 2026-01-23
