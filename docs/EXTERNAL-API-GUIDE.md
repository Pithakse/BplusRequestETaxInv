# คู่มือ External API / Open API

เอกสารนี้อธิบาย **External API และ Open API** ที่โปรแกรมเรียกใช้ การตั้งค่า และวิธีกำหนดค่าต่างๆ

---

## สรุปภาพรวม

| บริการ | ใช้ที่ | วัตถุประสงค์ | ไฟล์ config / เรียกใช้ |
|--------|--------|--------------|-------------------------|
| **Backend API (ของเรา)** | Frontend → Backend | API หลัก ใบกำกับภาษี, Auth, Admin | Frontend: `VITE_API_BASE_URL` |
| **DBD Open API** | Backend | ค้นหาข้อมูลนิติบุคคล (สำนักงานใหญ่) | Backend: `backend/src/routes/registry.routes.js` |
| **RD VAT Service** | Backend | ตรวจสอบเลขผู้เสียภาษี (สรรพากร) | Backend: `registry.routes.js` (username/password) |
| **LINE LIFF** | Frontend | ใช้เมื่อเปิดแอปใน LINE | Frontend: `VITE_LIFF_ID` |
| **LINE Messaging API (Line OA)** | Backend | แจ้งเตือนทาง LINE | Backend: `LINE_CHANNEL_ACCESS_TOKEN` |
| **SMS Web Hook** | Backend | แจ้งเตือนทาง SMS (สรุปสิ้นวัน, แจ้งไม่มีกิจกรรม) | Backend: `SMS_WEBHOOK_URL`, `SMS_API_KEY` (optional) |

---

## 1. Backend API (API หลักของโปรแกรม)

Frontend เรียก Backend ผ่าน URL เดียว ใช้สำหรับ Auth, Admin, ใบกำกับภาษี, ร้านค้า, DBD/RD lookup ผ่าน Backend

### การตั้งค่า

| ที่ตั้งค่า | ตัวแปร | ความหมาย | ค่าเริ่มต้น |
|------------|--------|-----------|-------------|
| **Frontend** | `VITE_API_BASE_URL` | URL ของ Backend (ไม่ใส่ `/api` ท้าย) | `http://localhost:3001` |
| **Backend** | `API_BASE_URL` | URL ที่ใช้สร้างลิงก์ในอีเมล (เช่น verify-email) | `http://localhost:3001` |

### ไฟล์ที่เกี่ยวข้อง

- **Frontend:** `frontend/src/lib/api-config.ts`, `frontend/.env` หรือ `.env.example`
- **Backend:** `backend/.env` → `API_BASE_URL`

### ตัวอย่างการตั้งค่า

**Frontend (`frontend/.env`):**
```env
# พัฒนาบนเครื่องเดียว
VITE_API_BASE_URL=http://localhost:3001

# Server แยกเครื่อง
# VITE_API_BASE_URL=http://192.168.1.100:3001

# Production
# VITE_API_BASE_URL=https://api.yourdomain.com
```

**Backend (`backend/.env`):**
```env
API_BASE_URL=http://localhost:3001
```

หมายเหตุ: ค่า `VITE_*` ถูกฝังตอน **build** ถ้าเปลี่ยนต้อง build frontend ใหม่

---

## 2. DBD Open API (กรมพัฒนาธุรกิจการค้า)

ใช้ค้นหาข้อมูลนิติบุคคลจากทะเบียน DBD (เฉพาะสำนักงานใหญ่, เลข 13 หลัก)

- **URL:** `https://openapi.dbd.go.th/api/v1/juristic_person`
- **เรียกจาก:** Backend เท่านั้น → route `POST /api/registry/dbd-lookup`
- **Frontend:** เรียก Backend `/api/registry/dbd-lookup` ไม่ได้เรียก DBD โดยตรง

### การตั้งค่า (Backend)

ปัจจุบันโค้ดเรียก DBD โดยส่งเฉพาะ header `Accept: application/json`  
ถ้า DBD กำหนดให้ใช้ API Key (เช่น ผ่านศูนย์ API ภาครัฐ) ให้เพิ่มใน `.env` และส่งใน header

| ตัวแปร (ถ้ามีในอนาคต) | ความหมาย |
|------------------------|----------|
| `DBD_OPEN_API_URL` | URL ฐาน (ค่าในโค้ด: `https://openapi.dbd.go.th/api/v1/juristic_person`) |
| `DBD_API_KEY` | API Key จาก DBD (ถ้าบริการกำหนดให้ใช้) |

**ไฟล์ที่เรียก DBD:** `backend/src/routes/registry.routes.js`  
- ถ้า DBD ต้องการ API Key ให้เพิ่มใน header เช่น `Authorization: Bearer ...` หรือ `Ocp-Apim-Subscription-Key: ...` ตามเอกสาร DBD

---

## 3. RD VAT Service (กรมสรรพากร)

ใช้ตรวจสอบข้อมูลผู้เสียภาษี (VAT) ผ่าน SOAP Service

- **URL:** `https://rdws.rd.go.th/serviceRD3/vatserviceRD3.asmx`
- **เรียกจาก:** Backend เท่านั้น → route `POST /api/registry/rd-vat-lookup`
- **รูปแบบ:** SOAP (XML)

### การตั้งค่า (Backend)

Backend อ่านค่าจาก `.env` ได้เลย (ค่าเริ่มต้นเป็น `anonymous` ตามที่บริการ RD กำหนด)

| ตัวแปร | ความหมาย | ค่าเริ่มต้น |
|--------|----------|-------------|
| `RD_VAT_SERVICE_URL` | URL SOAP | `https://rdws.rd.go.th/serviceRD3/vatserviceRD3.asmx` |
| `RD_USERNAME` | Username สำหรับ RD Service | `anonymous` |
| `RD_PASSWORD` | Password สำหรับ RD Service | `anonymous` |

**ไฟล์ที่เรียก RD:** `backend/src/routes/registry.routes.js`

**ตัวอย่าง (`backend/.env`):**
```env
# ใช้ค่าตั้งต้น (anonymous)
# RD_USERNAME=anonymous
# RD_PASSWORD=anonymous

# หรือใช้บัญชีที่กรมสรรพากรจัดให้ (ถ้ามี)
# RD_USERNAME=your_rd_username
# RD_PASSWORD=your_rd_password
```

---

## 4. LINE LIFF (ทางเลือก)

ใช้เมื่อให้ผู้ใช้เปิดแอปจากภายใน LINE (LIFF)

- **เรียกจาก:** Frontend เท่านั้น (ตอน init แอป)
- **ใช้สำหรับ:** รับ context ของ LINE (เช่น userId) ถ้าเปิดจาก LINE Client

### การตั้งค่า (Frontend)

| ตัวแปร | ความหมาย |
|--------|----------|
| `VITE_LIFF_ID` | LIFF ID จาก LINE Developers Console |

**ไฟล์ที่ใช้:** `frontend/src/pages/Index.tsx`, `frontend/src/pages/TouristVatRefund.tsx`  
- อ่าน `import.meta.env.VITE_LIFF_ID`  
- ถ้าไม่ใส่ LIFF จะไม่ init LIFF (แอปยังใช้ได้ปกติใน Browser)

**ตัวอย่าง (`frontend/.env`):**
```env
# ไม่ใช้ LINE
# VITE_LIFF_ID=

# ใช้ LINE LIFF
VITE_LIFF_ID=1234567890-abcdefgh
```

หมายเหตุ: ค่าถูกฝังตอน build ต้อง build ใหม่เมื่อเปลี่ยน

---

## 5. การตั้งค่า DBD / RD เพื่อให้ใช้งานได้

- **DBD (กรมพัฒนาธุรกิจการค้า):** โค้ดเรียก `https://openapi.dbd.go.th/api/v1/juristic_person/{juristicId}` โดยส่ง header `Accept: application/json` เท่านั้น  
  - ถ้า DBD กำหนดให้ใช้ API Key ให้ใส่ใน `backend/.env` เป็น `DBD_API_KEY=...` และแก้ไข `backend/src/routes/registry.routes.js` ให้ส่ง header ตามที่ DBD กำหนด (เช่น `Apikey: ...` หรือ `Authorization: Bearer ...`)
- **RD (กรมสรรพากร):** ตั้งค่าใน `backend/.env` ดังนี้ จึงจะเรียก RD VAT Service ได้  
  - `RD_VAT_SERVICE_URL` (ไม่ใส่ก็ได้ ถ้าใช้ URL มาตรฐาน)  
  - `RD_USERNAME` – ค่าเริ่มต้น `anonymous`  
  - `RD_PASSWORD` – ค่าเริ่มต้น `anonymous`  
  - ถกรมสรรพากรจัดให้มีบัญชี Username/Password แยก ให้ใส่ค่าจริงใน .env

**สรุป:** ไม่ต้องทำอะไรเพิ่มสำหรับ RD ถ้าใช้ค่า anonymous ได้；สำหรับ DBD ถ้าบริการต้องการ API Key ค่อยเพิ่ม `DBD_API_KEY` และส่งใน header ตามเอกสาร DBD

---

## สรุปไฟล์ที่เกี่ยวข้องกับการตั้งค่า

### Frontend (ตัวแปรต้องขึ้นต้น `VITE_`)

| ตัวแปร | ใช้สำหรับ | ค่าเริ่มต้น |
|--------|-----------|-------------|
| `VITE_API_BASE_URL` | URL Backend | `http://localhost:3001` |
| `VITE_LIFF_ID` | LINE LIFF (ถ้าใช้) | - |

**ที่เก็บค่า:** `frontend/.env` (หรือ copy จาก `frontend/.env.example`)  
**หมายเหตุ:** หลังแก้ `.env` ต้อง `npm run build` ใหม่

### Backend

| ตัวแปร | ใช้สำหรับ | ค่าเริ่มต้น |
|--------|-----------|-------------|
| `PORT` | พอร์ตที่ Backend ฟัง | `3001` |
| `API_BASE_URL` | URL ใช้สร้างลิงก์ (เช่น verify email) | `http://localhost:3001` |
| `CORS_ORIGIN` | Allow origin สำหรับ CORS | `*` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | เชื่อมต่อ MSSQL | - |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | JWT สำหรับ Auth | - |
| `ADMIN_SETUP_KEY` | คีย์ตั้งค่า admin คนแรก (ถ้าใช้) | - |
| `RD_VAT_SERVICE_URL`, `RD_USERNAME`, `RD_PASSWORD` | RD VAT Service | ดูตารางในหัวข้อ RD ด้านบน |

**ที่เก็บค่า:** `backend/.env` (หรือ copy จาก `backend/.env.example`)

---

## ลำดับการเรียก External API (จากมุมมองผู้ใช้)

1. **ผู้ใช้เปิด Frontend**  
   Frontend โหลด → อ่าน `VITE_API_BASE_URL` → เรียก Backend ตาม URL นี้

2. **เมื่อค้นหาข้อมูลนิติบุคคล (Step 2)**  
   - Frontend เรียก Backend: `POST /api/registry/dbd-lookup` หรือ `POST /api/registry/rd-vat-lookup`  
   - Backend เป็นคนเรียก DBD Open API หรือ RD VAT Service ตามลำดับ (สำนักงานใหญ่ใช้ DBD ก่อน, สาขาใช้ RD)

3. **เมื่อใช้ LINE**  
   Frontend อ่าน `VITE_LIFF_ID` แล้ว init LIFF (เรียก LINE SDK) เมื่อเปิดจาก LINE

---

## การตั้งค่า SMS (Web Hook) / Email

- **SMS (Web Hook):** ระบบส่ง SMS ผ่าน **Web Hook** ไปยัง SMS Provider ที่ผู้ดูแลระบบกำหนดใน **backend/.env**
  - ตัวแปร: `SMS_WEBHOOK_URL` (บังคับ), `SMS_API_KEY` (ถ้า Provider ต้องการ), `SMS_AUTH_HEADER` (ค่าเริ่มต้น `Apikey` หรือใช้ `Authorization`)
  - รูปแบบ: Backend ส่ง `POST` ไปยัง `SMS_WEBHOOK_URL` โดย body เป็น JSON `{ "phone": "เบอร์โทร", "message": "ข้อความ" }`
  - ผู้จัดการร้านใส่เบอร์โทรที่ **Admin → แท็บ "การแจ้งเตือน"** ในช่อง "SMS ผ่าน Web Hook" และเลือก Event เช่น สรุปสิ้นวันทาง SMS, แจ้งทาง SMS เมื่อไม่มีคำขอเกิน 1 วัน
  - ดูรายละเอียดใน [NOTIFY-SETTINGS.md](./NOTIFY-SETTINGS.md)
- **Email:** การส่งอีเมล (เช่น สรุปรายวัน, System Owner) ตั้งค่าใน **backend/.env เท่านั้น**  
  - ตัวแปร: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` (ดูใน backend/.env.example)  
  - **ไม่มีจอภาพใน Admin** สำหรับตั้งค่า SMTP — ต้องแก้ไฟล์ .env โดยตรง

---

## อ้างอิงในโค้ด

| บริการ | ไฟล์หลัก |
|--------|-----------|
| Backend API base URL (Frontend) | `frontend/src/lib/api-config.ts` |
| Backend API base URL (สร้างลิงก์อีเมล) | `backend/src/routes/auth.routes.js` |
| DBD Open API | `backend/src/routes/registry.routes.js` (`DBD_OPEN_API_URL`, `DBD_API_KEY`) |
| RD VAT | `backend/src/routes/registry.routes.js` (`RD_VAT_SERVICE_URL`, `RD_USERNAME`, `RD_PASSWORD`) |
| LINE LIFF | `frontend/src/pages/Index.tsx`, `TouristVatRefund.tsx` |
| Line OA (แจ้งเตือน) | `backend/src/services/notify.service.js` (`LINE_CHANNEL_ACCESS_TOKEN`) |
| SMS Web Hook | `backend/src/services/notify.service.js` (`SMS_WEBHOOK_URL`, `SMS_API_KEY`, `SMS_AUTH_HEADER`) |

---

---

## คู่มือที่เกี่ยวข้อง

- **ตั้งค่า Auth Provider (LINE, Email):** ดู [AUTH-PROVIDER-CONFIG.md](./AUTH-PROVIDER-CONFIG.md)

---

**อัปเดตล่าสุด:** ตามโค้ดในโปรเจกต์ ณ วันที่จัดทำคู่มือ
