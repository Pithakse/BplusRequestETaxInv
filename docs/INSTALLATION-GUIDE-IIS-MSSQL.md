# คู่มือการติดตั้งบน IIS + MSSQL (Express + MSSQL)

คู่มือนี้สำหรับการติดตั้งระบบใบกำกับภาษีบน **Windows Server + IIS + Microsoft SQL Server (MSSQL)** โดยใช้ **Express** เป็น Web Service เท่านั้น (ไม่มี Edge / Supabase)

**ชุดส่ง Tester:** ไม่ส่ง source code — รับเฉพาะ frontend-binary (dist เท่านั้น) และ backend-binary (dist + migrations + scripts, ไม่มี src/)

---

## สิ่งที่ต้องมี

- **Windows Server** (หรือ Windows 10/11 สำหรับทดสอบ)
- **IIS** (Internet Information Services)
- **Node.js** LTS (เช่น 18.x หรือ 20.x)
- **Microsoft SQL Server** หรือ **SQL Server Express**
- ไฟล์ส่งมอบ: **frontend-binary** (ZIP — มี dist เท่านั้น), **backend-binary** (ZIP — มี dist/app.js, migrations, scripts, node_modules)

---

## 1. เตรียม MSSQL

### หมายเหตุ: Production Deploy Package

สำหรับชุดส่ง Production ใช้สคริปต์ `scripts/create-production-deploy.ps1` เพื่อสร้าง ZIP ที่ `deploy/zips/` — แตก Frontend ZIP ไปยัง document root ของ IIS (มี web.config พร้อม SPA rewrite ไป index.html); Backend ZIP แตกแล้วรัน `npm ci` ก่อน `npm start`

### 1.1 สร้างฐานข้อมูล

1. เปิด **SQL Server Management Studio (SSMS)** หรือ **Azure Data Studio**
2. เชื่อมต่อด้วย Windows Authentication หรือ SQL Authentication
3. สร้างฐานข้อมูล:

```sql
CREATE DATABASE tax_invoice_db;
GO
```

### 1.2 รัน Schema (ครั้งแรก)

- **แนะนำ:** จากโฟลเดอร์ backend รัน `npm run migrate` (จะรัน migrations 001–009 ตามลำดับ)
- ชุดส่ง Tester: ใช้ `scripts/run-migrate.js` อ่านจากโฟลเดอร์ `migrations/`
- หรือรันไฟล์ใน `backend/src/migrations/` (หรือ `migrations/`) เรียง 001 ถึง 009 ด้วย SSMS/sqlcmd
- ไฟล์อ้างอิง DDL ฉบับเต็ม: `docs/mssql-schema.sql`

---

## 2. ติดตั้ง Backend (Web Service – Express)

### 2.1 แตกไฟล์ / คัดลอก Backend

- แตก `backend-binary-*.zip` (หรือคัดลอกโฟลเดอร์ backend) ไปยังตำแหน่งที่ต้องการ เช่น  
  `C:\TaxInvoice\backend`
- **ชุดส่ง Tester:** ภายในมี `dist/app.js`, `migrations/`, `scripts/run-migrate.js`, `package.json`, `package-lock.json` — ไม่มีโฟลเดอร์ `src/` และไม่รวม `node_modules/`

### 2.2 ติดตั้ง Dependencies (ZIP ไม่รวม node_modules — บังคับ)

```powershell
cd C:\TaxInvoice\backend
npm ci
```

### 2.3 ตั้งค่า `.env`

คัดลอก `.env.example` เป็น `.env` แล้วแก้ค่า:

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

- **ตำแหน่งติดตั้ง Web Service**: โฟลเดอร์ Backend อยู่ที่ใดก็ได้ (เช่น `C:\TaxInvoice\backend`)
- **พอร์ต**: กำหนดที่ `PORT=3001` (หรือพอร์ตอื่นตามต้องการ)
- ถ้าใช้ Named Instance: `DB_HOST=localhost\SQLEXPRESS`

### 2.4 รัน Migration

```powershell
npm run migrate
```

### 2.5 ทดสอบรัน Backend

```powershell
npm start
```

เปิด browser หรือ curl:

```powershell
curl http://localhost:3001/health
```

ควรได้ `{"status":"ok",...}`

### 2.6 สร้าง Admin คนแรก (ครั้งแรกเท่านั้น)

```powershell
curl -X POST http://localhost:3001/api/admin/setup -H "Content-Type: application/json" -d "{\"email\":\"admin@yourdomain.com\",\"password\":\"รหัสผ่านที่แข็งแรง\",\"fullName\":\"Admin\"}"
```

### 2.7 รัน Backend เป็น Service (Production)

- ใช้ **NSSM** หรือ **pm2-windows** ให้รัน `node dist/app.js` (ชุดส่ง Tester) หรือ `node src/app.js` (ชุดพัฒนา) — หรือ `npm start`  
- หรือใช้ **IIS + iisnode** ทำ reverse proxy ไปที่ Node (ดูคู่มือ DEPLOYMENT.md)

---

## 3. ติดตั้ง Frontend บน IIS

### 3.1 เตรียมไฟล์ Frontend

- แตก `frontend-binary-*.zip` (หรือใช้โฟลเดอร์ที่ build แล้ว)
- ข้างในจะมีโฟลเดอร์ **`dist`** — ใช้โฟลเดอร์นี้เป็น root ของเว็บ

### 3.2 กำหนด URL ของ Web Service (ถ้ายังไม่ได้ build ไว้)

ถ้า Frontend ถูก build โดยยังไม่ตั้ง `VITE_API_BASE_URL`:

- ต้อง **build ใหม่** โดยตั้งใน `frontend/.env` ก่อน build:
  - `VITE_API_BASE_URL=http://เครื่องที่รันBackend:3001`  
  - หรือถ้าใช้ reverse proxy: `VITE_API_BASE_URL=https://yourdomain.com`
- จากนั้นนำโฟลเดอร์ `dist` ใหม่ไปวางบน Server

ถ้า build ไว้แล้วและ URL ถูกต้อง — นำ `dist` ไปวางบน Server ได้เลย

### 3.3 คัดลอก dist ไปยัง Server

- คัดลอกทั้งโฟลเดอร์ **`dist`** ไปยัง Server เช่น  
  `C:\TaxInvoice\frontend\dist`  
  หรือ `C:\inetpub\wwwroot\tax-invoice\dist`

### 3.4 ตั้งค่า IIS

1. เปิด **IIS Manager**
2. **Sites** → คลิกขวา **Add Website**
   - **Site name**: TaxInvoice (หรือตามต้องการ)
   - **Physical path**: ชี้ไปที่โฟลเดอร์ `dist` (เช่น `C:\TaxInvoice\frontend\dist`)
   - **Binding**: Port 80 (หรือ 443 ถ้าใช้ HTTPS)
3. **Default Document**: ตรวจสอบมี `index.html`
4. (ถ้าใช้ React Router) ตั้ง **URL Rewrite** ให้ส่ง request ที่ไม่มีไฟล์จริงไปที่ `index.html`

### 3.5 ทดสอบ

- เปิด `http://your-server/` (หรือ port ที่ตั้ง)
- Login ด้วย admin ที่สร้างไว้
- ตรวจสอบว่าหน้าต่างๆ เรียก API ได้ (ถ้าเรียกไม่ได้ ให้ตรวจสอบ CORS และ `VITE_API_BASE_URL` ที่ใช้ตอน build)

---

## 4. Reverse Proxy (IIS) — ใช้ domain เดียว

ถ้าต้องการให้ผู้ใช้เข้าผ่าน domain เดียว (เช่น `https://tax.yourdomain.com`) และ API อยู่ที่ path `/api`:

1. ติดตั้ง **URL Rewrite** และ **ARR (Application Request Routing)** ใน IIS
2. ใส่ไฟล์ **`web.config`** ในโฟลเดอร์ `dist` ตามตัวอย่างใน `docs/DEPLOYMENT.md` (reverse proxy `/api` ไปที่ `http://localhost:3001`)
3. Build Frontend ด้วย `VITE_API_BASE_URL=` (ว่าง) หรือ `https://tax.yourdomain.com` เพื่อให้เรียก `/api` ผ่าน domain เดียว

---

## 5. สรุปตำแหน่งติดตั้งและ Config

| รายการ | ตำแหน่ง/Config |
|--------|-----------------|
| Web Service (Backend) | โฟลเดอร์ใดก็ได้ (เช่น `C:\TaxInvoice\backend`) |
| พอร์ต Backend | `backend/.env` → `PORT=3001` |
| ฐานข้อมูล | `backend/.env` → `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` |
| Frontend เรียก Web Service จากเครื่องใด | กำหนดใน `VITE_API_BASE_URL` ก่อน build Frontend |
| Frontend บน IIS | Physical path = โฟลเดอร์ `dist` |

---

## 6. ใช้ Scripts Deploy (ถ้ามี)

ในโฟลเดอร์ `scripts/` มีสคริปต์ช่วย Deploy สำหรับ IIS + MSSQL:

- **deploy-backend.ps1** — คัดลอก Backend, ติดตั้ง dependencies, รัน migration, (เลือก) start
- **deploy-frontend-iis.ps1** — คัดลอก dist ไปยัง path ที่กำหนด สำหรับ IIS
- **deploy-iis-mssql.ps1** — รัน deploy ทั้ง Backend และ Frontend ตามพารามิเตอร์

รันจากโฟลเดอร์โปรเจกต์หรือ scripts แล้วส่งพารามิเตอร์ตามคู่มือในสคริปต์

---

---

## 7. ลบของเดิม เพื่อทดสอบใหม่ (Fresh Database)

ถ้าต้องการลบข้อมูลและสร้าง Schema ใหม่ ดูขั้นตอนใน **docs/MIGRATION-AND-SCRIPTS.md** (ส่วน "ลบของเดิม เพื่อทดสอบใหม่")

สรุป: Drop database ใน MSSQL → สร้าง database ว่าง → จากโฟลเดอร์ backend รัน `npm run migrate` → สร้าง Admin ผ่าน `/api/admin/setup`

---

**Last Updated:** 2026-01-23
