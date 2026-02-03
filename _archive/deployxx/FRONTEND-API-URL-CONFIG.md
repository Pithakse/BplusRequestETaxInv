# การกำหนด URL ของ Web Service (Backend) ใน Frontend

## สรุป

**Frontend กำหนดได้จาก Config** ว่าให้เรียก Web Service จากเครื่องใด โดยใช้ตัวแปรสภาพแวดล้อม **`VITE_API_BASE_URL`**

- **ไม่ตั้งค่า** → ใช้ค่าเริ่มต้น `http://localhost:3001`
- **ตั้งใน `.env`** → Frontend จะเรียก API ไปที่ URL ที่กำหนด

---

## วิธีตั้งค่า

### 1. สร้างไฟล์ `.env` ในโฟลเดอร์ frontend

```bash
cd frontend
cp .env.example .env
```

### 2. แก้ไขค่าใน `.env`

```env
# เรียก Backend บนเครื่องเดียวกัน (พัฒนา)
VITE_API_BASE_URL=http://localhost:3001

# เรียก Backend บนเครื่องอื่นในเครือข่าย
# VITE_API_BASE_URL=http://192.168.1.100:3001

# เรียก Backend แบบ Production (มี domain)
# VITE_API_BASE_URL=https://api.yourdomain.com
```

- **ไม่ใส่พอร์ต** ถ้าใช้ 80 (http) หรือ 443 (https) ตามปกติ  
- **ไม่ใส่ `/api`** ท้าย URL — โปรแกรมจะต่อ path `/api/...` ให้เอง

### 3. รันใหม่

- **Development**: `npm run dev` → อ่านค่าจาก `.env` ทันที
- **Production build**: ก่อนรัน `npm run build` ต้องมีค่า `VITE_API_BASE_URL` ใน environment ตอน build (หรือใน `.env`) เพราะ Vite จะฝังค่านี้ลงในไฟล์ที่ build แล้ว

---

## จุดที่ Frontend ใช้ URL นี้

| จุดใช้งาน | ไฟล์ | หมายเหตุ |
|-----------|------|----------|
| API Adapter (CRUD, POS, Invoice, Users, Admin) | `lib/api-config.ts` → `api-adapter.ts` | ใช้ `VITE_API_BASE_URL` จาก api-config |
| Auth (Login, Refresh, Logout) | `lib/api-config.ts` → `auth-adapter.ts` | ใช้ค่าเดียวกัน |
| Tourist VAT Refund | `services/tourist-vat-refund.service.ts` | อ่าน `VITE_API_BASE_URL` โดยตรง |
| Company/Registry (DBD, RD) | `services/company-registry.service.ts` | อ่าน `VITE_API_BASE_URL` โดยตรง |
| Admin Setup | `pages/AdminSetup.tsx` | อ่าน `VITE_API_BASE_URL` โดยตรง |
| หน้า API Docs | `pages/ApiDocs.tsx` | แสดง base URL ตามค่าที่ตั้ง |

ทุกจุดใช้ค่าเดียวกันจาก **Config (`VITE_API_BASE_URL`)** ไม่มีการ hardcode localhost ใน path ของ API (มีแค่ค่า fallback เมื่อไม่ตั้ง env)

---

## ค่าเริ่มต้นเมื่อไม่ตั้ง Config

ถ้า **ไม่ตั้ง** `VITE_API_BASE_URL` ใน `.env` หรือ environment:

- ทุกจุดจะใช้ **`http://localhost:3001`** เป็นค่าเริ่มต้น  
- เหมาะสำหรับรัน Frontend และ Backend บนเครื่องเดียวกัน (พัฒนา)

---

## Production / Build

ตอน **build** (`npm run build`):

- ค่า `VITE_API_BASE_URL` ที่ใช้ตอน build จะถูกฝังลงในไฟล์ JavaScript
- ถ้าต้องการให้ deploy ไปแล้วเรียก Backend คนละเครื่อง ต้อง **ตั้ง `VITE_API_BASE_URL` ให้ตรงกับ URL ของ Backend จริงก่อนรัน build**

ตัวอย่าง (Windows PowerShell):

```powershell
$env:VITE_API_BASE_URL="https://api.yourdomain.com"
npm run build
```

หรือใส่ใน `.env` ในโฟลเดอร์ frontend แล้วรัน `npm run build` (Vite จะอ่าน `.env` ให้)

---

**อัปเดตล่าสุด:** 2026-01-28
