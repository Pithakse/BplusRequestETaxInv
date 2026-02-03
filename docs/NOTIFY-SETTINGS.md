# คู่มือการตั้งค่าแจ้งเตือน (Notify) สำหรับผู้จัดการร้าน

เอกสารนี้อธิบายการตั้งค่า **รับการแจ้งเตือนทาง Line OA (LINE Messaging API)**, **Email** และ **SMS (Web Hook)**  
**Line Notify ถูกลบออกแล้ว ใช้เฉพาะ LINE_CHANNEL_ACCESS_TOKEN (Line OA)**

---

## สรุปภาพรวม

- **Line OA:** ระบบส่งแจ้งเตือนทาง LINE ผ่าน **LINE Messaging API** โดยใช้ **LINE_CHANNEL_ACCESS_TOKEN** (Channel Access Token จาก LINE Developers Console) เท่านั้น
- ผู้จัดการร้านต้อง **ผูกบัญชี LINE** ที่แท็บ Dashboard (ปุ่ม "ผูกบัญชี LINE") จึงจะรับแจ้งเตือนทาง Line OA ได้
- **SMS (Web Hook):** ระบบส่ง SMS ผ่าน Web Hook ไปยัง SMS Provider ที่ผู้ดูแลระบบกำหนดใน backend/.env ผู้จัดการร้านใส่ **เบอร์โทรศัพท์** ที่แท็บ "การแจ้งเตือน" เพื่อรับ Event ที่เกี่ยวกับ SMS
- ผู้จัดการร้าน/Admin ไปที่ **Admin → แท็บ "การแจ้งเตือน"** เพื่อ **เลือก Event** และ (ถ้าต้องการรับ SMS) **ใส่เบอร์โทร**

---

## 1. โครงสร้าง Database

ตาราง **profiles** ใช้คอลัมน์:

| คอลัมน์ | ประเภท | คำอธิบาย |
|--------|--------|----------|
| `line_user_id` | NVARCHAR(255) NULL | LINE User ID (ได้จากการผูกบัญชี LINE) ใช้ส่งแจ้งเตือนทาง Line OA |
| `notify_events` | NVARCHAR(MAX) NULL | JSON array ของ event type ที่เปิดรับ เช่น `["daily_summary_line","no_activity_alert_line","daily_summary_sms"]` |
| `phone` | NVARCHAR(50) NULL | เบอร์โทรศัพท์สำหรับรับการแจ้งเตือนทาง SMS (Web Hook) |

---

## 2. API

| Method | Path | คำอธิบาย |
|--------|------|----------|
| GET | `/api/profile/notify-settings` | ดึงการตั้งค่าแจ้งเตือนของ user ปัจจุบัน (ต้องส่ง Authorization) |
| PATCH | `/api/profile/notify-settings` | อัปเดตการตั้งค่า (body: `notifyEvents`, `phone` optional) |

**Response ตัวอย่าง (GET):**
```json
{
  "lineEnabled": true,
  "notifyEvents": ["daily_summary_line", "no_activity_alert_line", "daily_summary_sms"],
  "phone": "0812345678"
}
```

**Request ตัวอย่าง (PATCH):**
```json
{
  "notifyEvents": ["daily_summary_line", "daily_summary_email", "daily_summary_sms", "no_activity_alert_sms"],
  "phone": "0812345678"
}
```

---

## 4. Event Types

| ค่า (value) | ช่องทาง | คำอธิบาย |
|-------------|--------|----------|
| `invoice_request_created` | LINE | เมื่อมีคำขอใบกำกับภาษีใหม่ (placeholder) |
| `invoice_ready` | LINE | เมื่อใบกำกับภาษีพร้อมดาวน์โหลด (placeholder) |
| `invoice_status_changed` | LINE | เมื่อสถานะใบกำกับภาษีเปลี่ยน (placeholder) |
| **`daily_summary_line`** | **LINE** | **สรุปสิ้นวัน** – ส่งทาง LINE ทุกสิ้นวัน: จำนวนการขอแต่ละประเภท (ใบกำกับ/e-VAT) ของวันนั้น, จำนวนที่บริการแล้ว, จำนวนค้างบริการ |
| **`daily_summary_email`** | **Email** | **สรุปรายวันทาง Email** – ส่งอีเมลสรุปตามวัน ตามร้าน ในเดือน: จำนวนการขอแต่ละประเภทของแต่ละวัน, บริการแล้ว, ค้างบริการ |
| **`daily_summary_sms`** | **SMS** | **สรุปสิ้นวันทาง SMS** – ส่งทาง SMS (Web Hook) ทุกสิ้นวัน (ต้องใส่เบอร์โทรที่แท็บการแจ้งเตือน และตั้งค่า SMS_WEBHOOK_URL ใน backend/.env) |
| **`no_activity_alert_line`** | **LINE** | **แจ้งเมื่อไม่มีคำขอเกิน 1 วัน** – ส่งทาง LINE เมื่อไม่มีคำขอใบกำกับภาษีหรือ e-VAT เกิน 1 วัน |
| **`no_activity_alert_sms`** | **SMS** | **แจ้งทาง SMS เมื่อไม่มีคำขอเกิน 1 วัน** – ส่งทาง SMS (Web Hook) เมื่อไม่มีคำขอใบกำกับภาษีหรือ e-VAT เกิน 1 วัน |

---

## 5. การรัน Job แจ้งเตือนรายวัน (Backend)

Event `daily_summary_line`, `daily_summary_email`, `daily_summary_sms`, `no_activity_alert_line`, `no_activity_alert_sms` ทำงานผ่าน **Daily Notify Job**:

- **สคริปต์:** `backend/scripts/run-daily-notify.js`
- **คำสั่ง:** จากโฟลเดอร์ `backend` รัน `npm run daily-notify`
- **แนะนำให้ตั้งเวลา (cron):** รันทุกวัน เช่น สิ้นวัน (23:59) หรือหลังเที่ยงคืน (00:05)

**ตัวอย่าง cron (Linux/macOS):**
```bash
# รันทุกวันเวลา 23:59
59 23 * * * cd /path/to/backend && npm run daily-notify
```

**สิ่งที่ Job ทำ:**
1. **daily_summary_line** – สำหรับแต่ละร้าน: สรุปจำนวนใบกำกับ + e-VAT (ขอใหม่วันนี้, บริการแล้ว, ค้างบริการ) ส่งทาง **Line OA** ให้ผู้จัดการร้านที่เปิด event นี้และมี **line_user_id** (ผูกบัญชี LINE แล้ว)
2. **daily_summary_email** – สรุปรายวันตามร้านในเดือน ส่งอีเมลไปที่อีเมลของ profile ผู้จัดการร้านที่เปิด event นี้ (**ต้องตั้งค่า SMTP ใน backend/.env เท่านั้น ไม่มีจอภาพตั้งค่า**)
3. **System Owner – LINE สรุปสิ้นวัน** – ส่งทาง **Line OA** ไปยัง System Owner (ตาม env `SYSTEM_OWNER_LINE_USER_ID` + `LINE_CHANNEL_ACCESS_TOKEN`): สรุปตามเลขผู้เสียภาษีทุกร้าน
4. **System Owner – Email สรุปเดือน** – ส่งอีเมลไปยัง System Owner (ตาม env `SYSTEM_OWNER_EMAIL`)
5. **no_activity_alert_line** – ถ้าไม่มีคำขอเกิน 24 ชั่วโมง ส่ง **Line OA** แจ้งเตือนให้ผู้จัดการร้านที่เปิด event นี้
6. **daily_summary_sms** – สำหรับแต่ละร้าน: สรุปสิ้นวันส่งทาง **SMS (Web Hook)** ให้ผู้จัดการร้านที่เปิด event นี้และมี **phone** ใน profile
7. **no_activity_alert_sms** – ถ้าไม่มีคำขอเกิน 24 ชั่วโมง ส่ง **SMS (Web Hook)** แจ้งเตือนให้ผู้จัดการร้านที่เปิด event นี้และมี **phone**

**การตั้งค่า Line OA (บังคับสำหรับแจ้งเตือนทาง LINE):**  
ใน `backend/.env` ตั้งค่า:
- `LINE_CHANNEL_ACCESS_TOKEN` – Channel Access Token จาก LINE Developers Console (Messaging API)

**การตั้งค่า System Owner:**  
ใน `backend/.env` (ถ้าต้องการรับสรุปทุกร้าน):
- `SYSTEM_OWNER_LINE_USER_ID` – LINE User ID ของผู้ดูแลระบบ (สำหรับรับสรุปสิ้นวันทาง Line OA)
- `SYSTEM_OWNER_EMAIL` – อีเมลสำหรับรับสรุปรายเดือน ตามวัน ตามร้าน

**การตั้งค่า SMTP / Email (ไม่มีจอภาพใน Admin):**  
การส่ง Email (สรุปรายวัน, System Owner) ตั้งค่าใน **backend/.env เท่านั้น** ไม่มีจอภาพให้กำหนดในโปรแกรม  
- ตั้งค่า: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` (ดูใน backend/.env.example)

**การตั้งค่า SMS (Web Hook):**  
การส่ง SMS (daily_summary_sms, no_activity_alert_sms) ตั้งค่าใน **backend/.env เท่านั้น**  
- ตั้งค่า: `SMS_WEBHOOK_URL` (บังคับ), `SMS_API_KEY` (ถ้า Provider ต้องการ), `SMS_AUTH_HEADER` (ค่าเริ่มต้น `Apikey`)  
- ผู้จัดการร้านใส่เบอร์โทรที่ **Admin → แท็บ "การแจ้งเตือน"** ในช่อง "SMS ผ่าน Web Hook" แล้วเลือก Event สรุปสิ้นวันทาง SMS / แจ้งทาง SMS เมื่อไม่มีคำขอเกิน 1 วัน

---

## 6. สรุป Checklist

- [ ] ตั้งค่า `LINE_CHANNEL_ACCESS_TOKEN` ใน backend/.env (Line OA)
- [ ] ผู้จัดการร้านผูกบัญชี LINE ที่ Admin → Dashboard (ปุ่ม "ผูกบัญชี LINE")
- [ ] ผู้จัดการร้านไปที่ Admin → แท็บ "การแจ้งเตือน" เลือก Event ที่ต้องการรับ (และถ้าต้องการรับ SMS ใส่เบอร์โทร) แล้วบันทึก
- [ ] ตั้งค่า SMTP ใน backend/.env ถ้าต้องการรับ Email สรุป (daily_summary_email) — **ไม่มีจอภาพตั้งค่า**
- [ ] ตั้งค่า SMS Web Hook ใน backend/.env ถ้าต้องการรับ SMS (daily_summary_sms, no_activity_alert_sms): `SMS_WEBHOOK_URL`, (ถ้าต้องการ) `SMS_API_KEY`, `SMS_AUTH_HEADER`
- [ ] ตั้ง cron ให้รัน `npm run daily-notify` ทุกวัน (เช่น 23:59) จากโฟลเดอร์ backend
- [ ] (ถ้าต้องการ) ตั้งค่า System Owner: `SYSTEM_OWNER_LINE_USER_ID`, `SYSTEM_OWNER_EMAIL` ใน backend/.env

---

**อัปเดตล่าสุด:** ตามโค้ดในโปรเจกต์ ณ วันที่จัดทำคู่มือ
