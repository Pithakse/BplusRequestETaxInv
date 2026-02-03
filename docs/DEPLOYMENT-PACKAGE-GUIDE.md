# คู่มือสร้างและใช้งาน Production Deploy Package

**อัปเดต:** 2026-02-01

---

## 1. สร้าง Deploy Package

### 1.1 รันสคริปต์

```powershell
cd scripts
.\create-production-deploy.ps1
```

สคริปต์จะดำเนินการ:
1. **Frontend:** `npm ci` (หรือ `npm install`) → `npm run build`
2. **Backend:** `npm ci` (หรือ `npm install`) → `npm run bundle`
3. สร้างโฟลเดอร์ `deploy/` พร้อม frontend และ backend
4. คัดลอกเอกสารและ DDL
5. สร้าง ZIP แยก Frontend และ Backend

### 1.2 ผลลัพธ์ (ตามที่ประกาศใน BINARY-DELIVERY-GUIDE)

```
deploy/
└── tax-invoice-v1.0.0-YYYYMMDD-HHMMSS/
    ├── tax-invoice-frontend-v1.0.0-YYYYMMDD-HHMMSS.zip
    ├── tax-invoice-backend-v1.0.0-YYYYMMDD-HHMMSS.zip
    ├── INSTALLATION-GUIDE.md          # คัดลอกจาก BINARY-DELIVERY-GUIDE
    ├── BINARY-PREPARATION-GUIDE-TH.md
    ├── QUICK-START.md                 # คัดลอกจาก BINARY-PREPARATION-QUICK-START
    ├── INSTALLATION-GUIDE-IIS-MSSQL.md
    ├── USER-MANUAL.md
    ├── TESTING-GUIDE.md
    ├── DEPLOYMENT.md
    ├── CHANGELOG.md
    ├── mssql-schema.sql
    ├── api-spec.yaml
    ├── NOTIFY-SETTINGS.md
    ├── AUTH-PROVIDER-CONFIG.md
    ├── migrations/                    # SQL 001–009
    ├── README.md
    └── DELIVERY-CHECKLIST.md
```

ZIP files และ *.md อยู่**ระดับเดียวกัน** (ไม่แยกโฟลเดอร์ zips/)

---

## 2. สิ่งที่ไม่รวมใน ZIP

ตามข้อกำหนด:
- `src` (source code)
- `node_modules`
- `.git`
- `package.json` (Frontend เท่านั้น — ไฟล์ static ไม่ต้องการ)
- `vite.config.*`
- `.env` (ใช้ `.env.example` เป็นเทมเพลต)

**Backend ZIP** ประกอบด้วย `package.json` และ `package-lock.json` เพื่อให้ผู้รับสามารถรัน `npm ci` หลังแตกไฟล์ได้

---

## 3. การ Deploy

### 3.1 Frontend (IIS)

1. แตก `tax-invoice-frontend-v1.0.0-*.zip` ไปยังโฟลเดอร์ที่เป็น document root (เช่น `C:\inetpub\wwwroot\tax-invoice`)
2. ไฟล์ `web.config` พร้อมใช้งาน — กำหนด URL Rewrite ให้ SPA ส่งไปที่ `index.html`
3. สร้าง Site ใน IIS ชี้ Physical path ไปที่โฟลเดอร์นั้น

### 3.2 Backend

1. แตก `tax-invoice-backend-v1.0.0-*.zip` ไปยัง Server (เช่น `C:\TaxInvoice\backend`)
2. รัน `npm ci` เพื่อติดตั้ง dependencies
3. `copy .env.example .env` แล้วแก้ค่า DB, JWT_SECRET ฯลฯ
4. รัน `npm run migrate`
5. รัน `npm start` หรือติดตั้งเป็น Windows Service (NSSM, pm2-windows)

---

## 4. เอกสารประกอบ

| ไฟล์ | รายละเอียด |
|------|-------------|
| USER-MANUAL.md | คู่มือผู้ใช้งาน |
| TESTING-GUIDE.md | คู่มือทดสอบระบบ |
| DEPLOYMENT.md | คู่มือ Deploy แบบเต็ม |
| INSTALLATION-GUIDE-IIS-MSSQL.md | ติดตั้งบน IIS + MSSQL |
| mssql-schema.sql | DDL ฉบับเต็ม |
| api-spec.yaml | OpenAPI specification |
| migrations/ | SQL migrations 001–009 |

---

## 5. หมายเหตุ

- **VITE_API_BASE_URL:** ต้องกำหนดใน `frontend/.env` ก่อน build เพื่อให้ Frontend เรียก API ได้ถูกต้อง
- **Backend:** หลังแตก ZIP ต้องรัน `npm ci` ก่อน (ZIP ไม่รวม node_modules เพื่อลดขนาด)
- **web.config:** ใช้สำหรับ IIS URL Rewrite module; ตรวจสอบว่าติดตั้งแล้ว
