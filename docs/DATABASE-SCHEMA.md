# Database Schema (MSSQL)

คู่มือนี้อธิบาย Database Schema สำหรับระบบใบกำกับภาษี / e-VAT Refund  
**Backend ใช้ Microsoft SQL Server (MSSQL) เท่านั้น**

**Last Updated:** 2026-01-23  
**Version:** 2.2.0

---

## สารบัญ

1. [ภาพรวม](#ภาพรวม)
2. [การสร้างฐานข้อมูล](#การสร้างฐานข้อมูล)
3. [ตารางหลัก](#ตารางหลัก)
4. [Migrations](#migrations)
5. [ไฟล์อ้างอิง](#ไฟล์อ้างอิง)

---

## ภาพรวม

- **DB Engine:** Microsoft SQL Server (MSSQL)
- **Schema ฉบับเต็ม (DDL):** `docs/mssql-schema.sql` — ใช้สำหรับอ้างอิงหรือ fresh install
- **การอัปเดต Schema:** ใช้ migrations ใน `backend/src/migrations/` (001–008) รันด้วย `npm run migrate` จากโฟลเดอร์ `backend`

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   pos_stores    │     │ invoice_requests│     │ buyer_profiles  │
├─────────────────┤     ├─────────────────┤     ├─────────────────┤
│ pos_tax_id (PK) │◄────│ pos_tax_id       │     │ id (PK)         │
│ branch_number   │     │ branch_no        │     │ entity_type     │
│ invoice_mode    │     │ buyer_id (FK)    │────►│ citizen_id      │
│ ...             │     │ status           │     │ company_tax_id  │
└─────────────────┘     │ document_*       │     │ ...             │
        │                └─────────────────┘     └─────────────────┘
        │                         │
        ▼                         ▼
┌─────────────────┐     ┌─────────────────────┐  ┌──────────────────────┐
│   profiles      │     │  invoice_items       │  │  invoice_summaries   │
│ line_user_id    │     │  invoice_summaries   │  │  tourist_vat_refunds │
│ notify_events   │     └─────────────────────┘  │  tourist_vat_refund_ │
│ phone           │                              │  items              │
└─────────────────┘                              └──────────────────────┘
```

---

## การสร้างฐานข้อมูล

### วิธีที่ 1: รัน Migrations (แนะนำ)

จากโฟลเดอร์ `backend`:

```bash
# 1. ตั้งค่า .env (DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, ...)
# 2. สร้าง database ว่างใน MSSQL (CREATE DATABASE YourDB;)
npm run migrate
```

จะรันไฟล์ `001_initial_schema.sql` ถึง `008_add_phone_to_profiles.sql` ตามลำดับ

### วิธีที่ 2: Fresh install จาก DDL เดียว

ถ้าต้องการสร้างฐานข้อมูลใหม่ทั้งหมดจากไฟล์เดียว:

1. สร้าง database ว่างใน MSSQL
2. เปิด `docs/mssql-schema.sql` และรันใน SQL Server Management Studio หรือ `sqlcmd` (แยก batch ตาม `GO`)

---

## ตารางหลัก

| ตาราง | คำอธิบาย |
|--------|----------|
| **profiles** | ผู้ใช้ระบบ (email, password_hash, email_verified, is_approved, line_user_id, notify_events, phone) |
| **user_roles** | บทบาท (admin, store_owner) และ pos_tax_id |
| **pos_stores** | ร้านค้า POS (invoice_mode: tax_only | tourist_only | both) |
| **buyer_profiles** | ผู้ซื้อ (individual/company) |
| **invoice_requests** | คำขอใบกำกับภาษีเต็มรูป (status: pending, completed, cancelled; document_file_*) |
| **invoice_items** | รายการสินค้าในใบกำกับ |
| **invoice_summaries** | สรุปยอดใบกำกับ |
| **tourist_vat_refunds** | คำขอ e-VAT Refund สำหรับนักท่องเที่ยว (document_file_*) |
| **tourist_vat_refund_items** | รายการใน e-VAT Refund |

### คอลัมน์สำคัญใน profiles

| คอลัมน์ | ประเภท | คำอธิบาย |
|--------|--------|----------|
| line_user_id | NVARCHAR(255) NULL | LINE User ID สำหรับ Line OA (แจ้งเตือน) |
| notify_events | NVARCHAR(MAX) NULL | JSON array ของ event เช่น ["daily_summary_line","daily_summary_sms"] |
| phone | NVARCHAR(50) NULL | เบอร์โทรสำหรับ SMS Web Hook |

---

## Migrations

| ไฟล์ | คำอธิบาย |
|------|----------|
| 001_initial_schema.sql | profiles, user_roles, pos_stores, buyer_profiles, invoice_requests, invoice_items, invoice_summaries |
| 002_add_admin_approval.sql | is_approved, approved_by, approved_at, rejection_reason ใน profiles |
| 003_add_invoice_mode_to_pos_stores.sql | invoice_mode ใน pos_stores |
| 004_add_tourist_vat_refunds.sql | tourist_vat_refunds, tourist_vat_refund_items |
| 005_add_line_user_id_to_profiles.sql | line_user_id ใน profiles |
| 006_add_notify_settings_to_profiles.sql | line_notify_token (deprecated), notify_events |
| 007_add_request_document.sql | document_file_path, document_file_name, document_uploaded_at ใน invoice_requests และ tourist_vat_refunds |
| 008_add_phone_to_profiles.sql | phone ใน profiles (SMS Web Hook) |

**คำสั่งรัน:** จากโฟลเดอร์ `backend`: `npm run migrate` (เรียก `node src/migrations/run.js`)

---

## ไฟล์อ้างอิง

| ไฟล์ | คำอธิบาย |
|------|----------|
| docs/mssql-schema.sql | DDL ฉบับเต็ม (อ้างอิง / fresh install) |
| backend/src/migrations/*.sql | Migration แต่ละรุ่น |
| backend/src/migrations/run.js | สคริปต์รัน migrations |
| docs/NOTIFY-SETTINGS.md | การตั้งค่าแจ้งเตือน (LINE, Email, SMS) |

---

**อัปเดตล่าสุด:** 2026-01-23
