# Migrations และ Scripts

คู่มือการรัน Migrations และ Scripts หลักของโปรเจกต์ (Backend = Express + MSSQL)

**Last Updated:** 2026-01-31

---

## 1. Backend Scripts (โฟลเดอร์ `backend`)

### ชุดพัฒนา (มี source)

| คำสั่ง | คำอธิบาย |
|--------|----------|
| `npm start` | รัน Backend API (`node src/app.js`) |
| `npm run dev` | รัน Backend แบบพัฒนา (nodemon) |
| `npm run migrate` | รัน Database Migrations 001–009 (`node src/migrations/run.js`) |
| `npm run daily-notify` | รัน Job แจ้งเตือนรายวัน (LINE, Email, SMS) — ใช้กับ cron |

### ชุดส่ง Tester (no source – runtime only)

ชุดที่ build ด้วย `scripts/build-backend-binary.ps1` (ค่าเริ่มต้น ไม่ส่ง source):

| คำสั่ง | คำอธิบาย |
|--------|----------|
| `npm start` | รัน Backend API (`node dist/app.js`) |
| `npm run migrate` | รัน Migrations (`node scripts/run-migrate.js`) |

- โครงสร้าง: `dist/app.js`, `migrations/*.sql`, `scripts/run-migrate.js`, `node_modules`, `package.json`, `.env.example`
- ไม่มีโฟลเดอร์ `src/` — ไม่มี daily-notify ในชุดส่ง Tester (ใช้ได้เมื่อรันจาก source เท่านั้น)

### รัน Migrations

```bash
cd backend
# ต้องตั้งค่า .env (DB_HOST, DB_USER, DB_PASSWORD, DB_NAME) ให้ถูกต้อง
npm run migrate
```

จะรันไฟล์ใน `backend/src/migrations/` (หรือชุดส่ง: `migrations/`) เรียงตามชื่อ:

- 001_initial_schema.sql  
- 002_add_admin_approval.sql  
- 003_add_invoice_mode_to_pos_stores.sql  
- 004_add_tourist_vat_refunds.sql  
- 005_add_line_user_id_to_profiles.sql  
- 006_add_notify_settings_to_profiles.sql  
- 007_add_request_document.sql  
- 008_add_phone_to_profiles.sql  
- 009_add_reset_password_to_profiles.sql  

---

## 2. ลบของเดิม เพื่อทดสอบใหม่ (Fresh Database)

ถ้าต้องการลบข้อมูลเดิมและสร้าง Schema ใหม่:

### วิธีที่ 1: Drop Database แล้วสร้างใหม่ + รัน Migrations

1. เปิด **SQL Server Management Studio** หรือ **sqlcmd**
2. ลบฐานข้อมูลเดิม (ถ้ามี):
   ```sql
   USE master;
   GO
   DROP DATABASE IF EXISTS tax_invoice_db;  -- หรือชื่อ DB ที่ใช้
   GO
   CREATE DATABASE tax_invoice_db;
   GO
   ```
3. จากโฟลเดอร์ backend รัน:
   ```bash
   npm run migrate
   ```
4. สร้าง Admin คนแรก:
   ```bash
   curl -X POST http://localhost:3001/api/admin/setup -H "Content-Type: application/json" -d "{\"email\":\"admin@example.com\",\"password\":\"YourSecurePassword\",\"fullName\":\"Admin\"}"
   ```

### วิธีที่ 2: รัน DDL ฉบับเต็ม (ไม่ใช้ Migrations)

1. สร้าง database ว่าง
2. เปิด `docs/mssql-schema.sql` ใน SSMS
3. รันสคริปต์ทั้งหมด (แยก batch ตาม `GO`)

---

## 3. Daily Notify Job (Cron)

สำหรับส่งแจ้งเตือนรายวัน (สรุป LINE/Email/SMS, แจ้งไม่มีกิจกรรม):

- **สคริปต์:** `backend/scripts/run-daily-notify.js`
- **คำสั่ง:** จากโฟลเดอร์ `backend`: `npm run daily-notify`
- **Cron ตัวอย่าง (รันทุกวัน 23:59):**
  ```text
  59 23 * * * cd /path/to/backend && npm run daily-notify
  ```

ต้องตั้งค่าใน `backend/.env`:  
`LINE_CHANNEL_ACCESS_TOKEN`, (ถ้าต้องการ Email) SMTP, (ถ้าต้องการ SMS) `SMS_WEBHOOK_URL` — ดู `docs/NOTIFY-SETTINGS.md`

---

## 4. Scripts โฟลเดอร์ `scripts/` (รากโปรเจกต์)

| สคริปต์ | คำอธิบาย |
|--------|----------|
| build-backend-binary.ps1 | Build backend สำหรับส่งมอบ (ค่าเริ่มต้น: no source — dist + migrations + scripts) |
| build-frontend-binary.ps1 | Build frontend (dist เท่านั้น — ไม่ส่ง source) |
| build-all-binaries.ps1 | Build ทั้ง backend และ frontend (ชุดส่ง Tester ไม่รวม source code) |
| create-zip-files.ps1 | สร้างไฟล์ ZIP จาก binary |
| create-delivery-package.ps1 | สร้างชุดส่งมอบ |
| deploy-backend.ps1 | Deploy backend ไปยัง server |
| deploy-frontend-iis.ps1 | Deploy frontend (dist) ไปยัง IIS |
| deploy-iis-mssql.ps1 | Deploy รวม IIS + MSSQL |
| start-frontend-dev.ps1 | รัน frontend แบบพัฒนา |

รันจากโฟลเดอร์โปรเจกต์หรือ `scripts/` ตามที่สคริปต์กำหนด

---

## 5. ไฟล์อ้างอิง

| ไฟล์ | คำอธิบาย |
|------|----------|
| docs/mssql-schema.sql | DDL ฉบับเต็ม (อ้างอิง / fresh install) |
| docs/DATABASE-SCHEMA.md | คู่มือ Schema และ Migrations |
| docs/NOTIFY-SETTINGS.md | การตั้งค่าแจ้งเตือนและ Daily Notify |
| backend/.env.example | ตัวอย่างตัวแปร environment ของ Backend |
