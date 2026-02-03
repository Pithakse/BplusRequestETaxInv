# คู่มือ Deploy – ระบบใบกำกับภาษี (Express + MSSQL)

ระบบใช้ **Express + MSSQL** เท่านั้น (ไม่มี Edge / Supabase ในโหมดใช้งาน)

**ชุดส่ง Production:** ไม่ส่ง source code — Frontend เฉพาะ dist + web.config; Backend เฉพาะ dist/app.js + migrations + scripts

- **Web Service (Backend)**: Express.js — ตำแหน่งติดตั้งและ URL กำหนดได้จาก Config (ชุดส่ง: รัน `node dist/app.js`)
- **ฐานข้อมูล**: Microsoft SQL Server (MSSQL)
- **Frontend**: เรียก Web Service ผ่าน `VITE_API_BASE_URL` (กำหนดใน `.env` ก่อน build)

## สร้าง Production Deploy Package

รันสคริปต์เพื่อสร้างแพ็กเกจ Deploy พร้อม ZIP แยก Frontend และ Backend:

```powershell
cd scripts
.\create-production-deploy.ps1
```

ผลลัพธ์จะอยู่ที่ `deploy/tax-invoice-v1.0.0-YYYYMMDD-HHMMSS/`:
- **ZIP files** (ระดับเดียวกับ *.md): tax-invoice-frontend-v*.zip, tax-invoice-backend-v*.zip
- **เอกสาร:** INSTALLATION-GUIDE.md, BINARY-PREPARATION-GUIDE-TH.md, QUICK-START.md, INSTALLATION-GUIDE-IIS-MSSQL.md, USER-MANUAL.md, TESTING-GUIDE.md, DEPLOYMENT.md, CHANGELOG.md, mssql-schema.sql, api-spec.yaml, migrations/, README.md, DELIVERY-CHECKLIST.md

**ข้อจำกัดใน ZIP:** ไม่รวม src, node_modules, .git, package.json (Frontend เท่านั้น), vite.config.*, .env

หลังแตก Backend ZIP: รัน `npm ci` ก่อน `npm start`

---

## 1. โครงสร้างที่แนะนำบน Server

ตัวอย่างตำแหน่งติดตั้ง (ปรับได้ตามนโยบายของหน่วยงาน):

```
C:\TaxInvoice\                    # หรือ path อื่น
  backend\                         # โฟลเดอร์ Backend (Express)
    src\
    node_modules\
    package.json
    .env                           # ค่า DB, PORT, JWT
  frontend\                        # โฟลเดอร์ Frontend (static)
    dist\                          # ไฟล์จาก build (สำหรับ IIS)
  logs\
```

---

## 2. เตรียม MSSQL

1. สร้างฐานข้อมูลใน SQL Server (หรือ SQL Express):

```sql
CREATE DATABASE tax_invoice_db;
GO
```

2. รัน Schema / Migration:
   - ชุดส่ง Tester: ใช้ `migrations/*.sql` และ `npm run migrate` (รัน `scripts/run-migrate.js`)
   - ชุดพัฒนา: ใช้ไฟล์ใน `backend/src/migrations/` (เรียง 001–009)
   - หรือรัน `docs/mssql-schema.sql` เป็นอ้างอิง

บนเครื่อง Server:

```powershell
cd C:\TaxInvoice\backend
npm run migrate
```

(ต้องตั้ง `.env` ให้เชื่อมต่อ DB ได้ก่อน)

---

## 3. ติดตั้งและรัน Backend (Web Service)

### 3.1 คัดลอกและติดตั้ง

- คัดลอกโฟลเดอร์ Backend (จาก delivery ZIP หรือจาก repo `backend/`) ไปยัง Server เช่น `C:\TaxInvoice\backend`
- **ชุดส่ง Tester (no source):** ภายในมี `dist/app.js`, `migrations/`, `scripts/run-migrate.js`, `node_modules` — ไม่ต้อง `npm install` ถ้า ZIP รวม node_modules แล้ว

```powershell
cd C:\TaxInvoice\backend
# ถ้า ZIP ไม่รวม node_modules: npm install --omit=dev
```

### 3.2 ตั้งค่า `.env`

สร้าง/แก้ไฟล์ `.env` ในโฟลเดอร์ backend:

```env
PORT=3001
NODE_ENV=production

# MSSQL
DB_HOST=localhost
DB_PORT=1433
DB_USER=sa
DB_PASSWORD=รหัสผ่านที่ปลอดภัย
DB_NAME=tax_invoice_db

# JWT
JWT_SECRET=สตริงยาวแบบสุ่มสำหรับ production
JWT_EXPIRES_IN=7d
```

- **ตำแหน่ง Web Service**: Backend ฟังที่ `http://0.0.0.0:PORT` (เช่น port 3001) — เปลี่ยน port ได้ที่ `PORT`
- ถ้าใช้ Named Instance: `DB_HOST=localhost\SQLEXPRESS` (ตามที่ใช้ใน LOCAL-TESTING-GUIDE)

### 3.3 รัน Migration

```powershell
npm run migrate
```

### 3.4 รัน Backend

**ทดสอบ (foreground):**

```powershell
npm start
```

**Production บน Windows Server:**

- ใช้ **NSSM** หรือ **pm2-windows** ให้รัน `node src/app.js` เป็น Windows Service
- หรือใช้ **IIS + iisnode** ทำ reverse proxy ไปที่ Node (ดูด้านล่าง)

ตรวจสอบ:

```powershell
curl http://localhost:3001/health
```

ควรได้ `{"status":"ok",...}`

### 3.5 สร้าง Admin คนแรก (ครั้งแรกเท่านั้น)

```powershell
curl -X POST http://localhost:3001/api/admin/setup -H "Content-Type: application/json" -d "{\"email\":\"admin@yourdomain.com\",\"password\":\"รหัสผ่านที่แข็งแรง\",\"fullName\":\"Admin\"}"
```

---

## 4. ติดตั้ง Frontend (IIS)

### 4.1 Build Frontend (บนเครื่อง Build หรือ CI)

**กำหนด URL ของ Web Service ก่อน build:**

ใน `frontend/.env` (หรือ environment ตอน build):

```env
VITE_API_BASE_URL=http://your-server:3001
```

ถ้า Backend กับผู้ใช้เข้าผ่าน domain เดียว (reverse proxy):

```env
VITE_API_BASE_URL=https://tax.yourdomain.com
```

จากนั้น:

```powershell
cd frontend
npm install
npm run build
```

จะได้โฟลเดอร์ `dist/`

### 4.2 นำ dist ไปวางบน Server

- คัดลอกทั้งโฟลเดอร์ `dist/` ไปยัง Server เช่น `C:\inetpub\wwwroot\tax-invoice\dist` หรือ `C:\TaxInvoice\frontend\dist`

### 4.3 ตั้งค่า IIS

1. เปิด **IIS Manager**
2. **Sites** → คลิกขวา **Add Website**
   - **Site name**: TaxInvoice (หรือตามต้องการ)
   - **Physical path**: ชี้ไปที่โฟลเดอร์ `dist` (เช่น `C:\TaxInvoice\frontend\dist`)
   - **Port**: 80 หรือ 443 (ถ้าใช้ HTTPS)
3. **Default Document**: ตรวจสอบมี `index.html`
4. ถ้าใช้ React Router: ตั้ง **URL Rewrite** ให้ส่ง request ที่ไม่มีไฟล์จริงไปที่ `index.html`

ทดสอบ: เปิด `http://your-server/` (หรือ port ที่ตั้ง)

---

## 5. Reverse Proxy (IIS) — ให้ Frontend และ API ใช้ domain เดียว

ถ้าต้องการให้ผู้ใช้เข้าผ่าน domain เดียว (เช่น `https://tax.yourdomain.com`) และ API อยู่ที่ path `/api`:

1. ติดตั้ง **URL Rewrite** และ **ARR (Application Request Routing)** ใน IIS
2. สร้าง Site ชี้ไปที่ `dist` (ตาม 4.3)
3. เพิ่ม rule ใน `web.config` ที่โฟลเดอร์ `dist`:

ตัวอย่าง `web.config` ในโฟลเดอร์ dist:

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="API" stopProcessing="true">
          <match url="^api/(.*)" />
          <action type="Rewrite" url="http://localhost:3001/api/{R:1}" />
          <serverVariables>
            <set name="HTTP_X_ORIGINAL_ACCEPT_ENCODING" value="{HTTP_ACCEPT_ENCODING}" />
          </serverVariables>
        </rule>
        <rule name="SPA">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
```

ในกรณีนี้:
- Backend ยังรันที่ `http://localhost:3001`
- Frontend ควร build ด้วย `VITE_API_BASE_URL=` (ว่าง) หรือ `VITE_API_BASE_URL=https://tax.yourdomain.com` เพื่อให้เรียก `/api` ผ่าน domain เดียว

---

## 6. สรุปตำแหน่งติดตั้งและ Config

| รายการ | ตำแหน่ง/Config |
|--------|-----------------|
| Web Service (Backend) | โฟลเดอร์ใดก็ได้ (เช่น `C:\TaxInvoice\backend`) — รัน `node src/app.js` หรือผ่าน NSSM/pm2 |
| พอร์ต Backend | กำหนดใน `backend/.env` → `PORT=3001` |
| ฐานข้อมูล | MSSQL — กำหนดใน `backend/.env` → `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` |
| Frontend เรียก Web Service จากเครื่องใด | กำหนดใน `frontend/.env` ก่อน build → `VITE_API_BASE_URL=http://เครื่องที่รันBackend:3001` |
| Frontend บน IIS | Physical path ชี้ไปที่โฟลเดอร์ `dist` |

---

## 7. Checklist ก่อน Production

- [ ] MSSQL สร้าง DB และรัน migration แล้ว
- [ ] Backend `.env` ตั้งค่า DB, PORT, JWT_SECRET ถูกต้อง
- [ ] รัน `npm run migrate` สำเร็จ
- [ ] Backend รันและ `GET /health` ได้ response ปกติ
- [ ] สร้าง Admin คนแรกผ่าน `POST /api/admin/setup`
- [ ] Build Frontend โดยตั้ง `VITE_API_BASE_URL` ให้ชี้ไปที่ Backend (หรือ domain ที่ reverse proxy)
- [ ] นำ `dist/` ไปวางบน IIS และตั้ง Default Document / URL Rewrite
- [ ] ทดสอบจาก Browser: Login, ขอใบกำกับ, ตรวจสอบข้อมูลลง DB

---

**อัปเดตล่าสุด:** 2026-02-01
