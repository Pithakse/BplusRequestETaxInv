# Flow การยืนยันตัวตนและสิทธิ์ (โหมด Admin)

คู่มืออธิบาย **Flow การสมัครสมาชิก, การยืนยันตัวตน, การอนุมัติ, การผูก LINE และการจัดการสิทธิ์** ในระบบที่ใช้ Backend Express + MSSQL

**Last Updated:** 2026-01-23

---

## 1. Flow การยืนยันตัวตน (ปัจจุบัน)

ระบบมี **การยืนยันตัวตนทางอีเมลเท่านั้น** (ไม่มี SMS หรือ LINE สำหรับยืนยันตัวตนตอนสมัคร)

### 1.1 สมัครสมาชิก (Register)

- **Endpoint:** `POST /api/auth/register`
- **Body:** `email`, `password`, `fullName`, (optional) `role`, (optional) `posTaxId` (บังคับเมื่อ role = store_owner)
- **สิ่งที่เกิดขึ้น:**
  1. สร้าง profile ใน DB: `email_verified = 0`, `is_approved = 0`, สร้าง `verification_token` (หมดอายุ 24 ชม.)
  2. ถ้าระบบตั้งค่า SMTP ใน `backend/.env` (SMTP_HOST, SMTP_USER, SMTP_PASS, MAIL_FROM) → **ส่งอีเมลยืนยัน** ไปที่อีเมลที่สมัคร โดยมีลิงก์ `{API_BASE_URL}/api/auth/verify-email?token=...`
  3. ถ้าไม่ตั้งค่า SMTP → ไม่มีการส่งอีเมล (ผู้ใช้จะไม่ได้รับลิงก์ยืนยัน; ต้องให้ Admin อนุมัติโดยตรง แล้วระบบจะตั้ง `email_verified = 1` ให้เมื่ออนุมัติ)

### 1.2 ยืนยันอีเมล (Email Verification)

- **ช่องทาง:** อีเมลเท่านั้น (ไม่มี SMS / LINE สำหรับขั้นตอนนี้)
- **วิธี:** ผู้สมัครคลิกลิงก์ในอีเมลที่ส่งจากระบบ (หรือเปิด URL เองถ้าระบบไม่ได้ส่งอีเมล)
- **Endpoint:** `GET /api/auth/verify-email?token=...`
- **สิ่งที่เกิดขึ้น:**
  - ถ้า token ถูกต้องและยังไม่หมดอายุ: ตั้ง `email_verified = 1`, ล้าง token
  - ถ้าผู้ใช้มี role = admin: ตั้ง `is_approved = 1` ด้วย (admin ใช้ได้ทันที)
  - ถ้า role = store_owner หรือไม่มี role: ยัง `is_approved = 0` → **รอการอนุมัติจาก System Owner**

### 1.3 หลัง System Owner อนุมัติ

- **Endpoint:** `POST /api/admin/users/:userId/approve` (Admin เท่านั้น)
- **สิ่งที่เกิดขึ้น (หลังแก้ไขล่าสุด):**
  - ตั้ง `is_approved = 1` **และ** `email_verified = 1` (เพื่อให้ผู้ใช้ล็อกอินด้วยอีเมล/รหัสผ่านได้ทันที)
  - ล้าง `verification_token` / `verification_expires_at`
- **ผล:** ผู้ที่ถูกอนุมัติสามารถ **Login ตามอีเมลที่สมัคร** ได้ทันที (ทั้งสิทธิ์ Admin และผู้จัดการร้าน)

### สรุป Flow การยืนยันตัวตน

| ขั้นตอน | ช่องทาง | หมายเหตุ |
|--------|--------|----------|
| สมัคร | ฟอร์มเว็บ | ใส่ email, password, fullName, (role, posTaxId) |
| ส่งลิงก์ยืนยัน | **อีเมล** | ใช้ได้เมื่อตั้งค่า SMTP ใน backend/.env |
| ยืนยันอีเมล | คลิกลิงก์ในอีเมล | เปิด GET /api/auth/verify-email?token=... |
| อนุมัติโดย Admin | หน้า Admin → รายการรออนุมัติ | หลังอนุมัติ ระบบตั้ง email_verified=1 ด้วย → ล็อกอินได้ |

**หมายเหตุ:** ไม่มีการยืนยันตัวตนทาง SMS หรือ LINE ในขั้นตอนสมัคร/ยืนยันอีเมล LINE ใช้สำหรับ **การล็อกอินหรือผูกบัญชี** หลังจากมีบัญชีแล้ว (ดูหัวข้อ 3)

---

## 2. ปัญหา "หลังอนุมัติแล้ว Login ไม่ได้"

**สาเหตุ (ก่อนแก้ไข):** ระบบตรวจสอบทั้ง `email_verified` และ `is_approved` ตอน Login แต่ตอน Admin อนุมัติเดิมตั้งเฉพาะ `is_approved = 1` ไม่ได้ตั้ง `email_verified = 1` ดังนั้นผู้ที่สมัครแล้วไม่เคยคลิกลิงก์ยืนยันอีเมล (หรือระบบไม่ได้ส่งอีเมล) จึงยัง `email_verified = 0` → Login ถูกปฏิเสธ

**การแก้ไข:** เมื่อ System Owner อนุมัติผู้ใช้ (`POST /api/admin/users/:userId/approve`) ระบบจะตั้ง **ทั้ง** `is_approved = 1` และ `email_verified = 1` (และล้าง verification token) ดังนั้นหลังอนุมัติแล้ว ผู้สมัครสามารถ **Login ด้วยอีเมลและรหัสผ่าน** ได้ทันที (ทั้งสิทธิ์ Admin และผู้จัดการร้าน)

---

## 3. การเชื่อมระหว่างผู้สมัครกับ LINE

LINE **ไม่ได้ใช้สำหรับยืนยันตัวตนตอนสมัคร** แต่ใช้สำหรับ:

1. **ล็อกอินด้วย LINE** (ถ้ามีการผูกบัญชีแล้ว)
2. **ผูกบัญชี LINE กับบัญชีอีเมล** (เพื่อรับแจ้งเตือนทาง Line OA และ/หรือล็อกอินด้วย LINE ในครั้งถัดไป)

### 3.1 Flow การผูก LINE (Link Line)

1. ผู้ใช้ **ล็อกอินด้วยอีเมล/รหัสผ่าน** ก่อน (ต้องเป็นบัญชีที่ยืนยันอีเมลและได้รับการอนุมัติแล้ว)
2. ไปที่ **Admin → แท็บ Dashboard**
3. เปิดหน้า Dashboard **ผ่านแอป LINE** (LIFF) แล้วกดปุ่ม **"ผูกบัญชี LINE"**
4. Frontend รับ `idToken` จาก LINE (LIFF) ส่งไปที่ Backend: `POST /api/auth/link-line` (ส่ง Header `Authorization: Bearer {accessToken}` และ body `{ idToken }`)
5. Backend ตรวจสอบ idToken กับ LINE, อัปเดต `profiles.line_user_id` สำหรับ user ปัจจุบัน
6. หลังจากนั้นผู้ใช้สามารถ **ล็อกอินด้วย LINE** ผ่าน `POST /api/auth/line-login` (ส่ง `idToken`) โดยไม่ต้องใส่รหัสผ่าน

### 3.2 ข้อกำหนด

- **Backend:** ต้องตั้ง `LIFF_CHANNEL_ID` ใน `.env` (ใช้ตรวจสอบ idToken กับ LINE)
- **Frontend:** ต้องตั้ง `VITE_LIFF_ID` เพื่อเปิด LIFF ใน LINE
- ผู้ใช้ต้อง **ล็อกอินด้วยอีเมลก่อน** แล้วจึงผูก LINE ได้ (ไม่สามารถผูก LINE ก่อนมีบัญชีอีเมล)

---

## 4. การจัดการ Forget Password (ลืมรหัสผ่าน)

**Flow ปัจจุบัน:**

1. **ขอรีเซ็ตรหัสผ่าน:** หน้าเข้าสู่ระบบ → คลิก "ลืมรหัสผ่าน?" → ไปหน้า `/forgot-password` → กรอกอีเมล → กด "ส่งลิงก์รีเซ็ตรหัสผ่าน"
   - **Backend:** `POST /api/auth/forgot-password` (body: `{ email }`) → สร้าง token หมดอายุใน 1 ชม. บันทึกใน `profiles.reset_password_token`, `profiles.reset_password_expires_at` → ส่งอีเมลที่มีลิงก์ไปยัง Frontend (ถ้าตั้งค่า SMTP แล้ว)
   - **ลิงก์ในอีเมล:** ใช้ `FRONTEND_BASE_URL` ใน backend `.env` (หรือ fallback `API_BASE_URL`) เช่น `http://localhost:5173/reset-password?token=...`
2. **ตั้งรหัสผ่านใหม่:** ผู้ใช้คลิกลิงก์ในอีเมล → เปิดหน้า `/reset-password?token=...` → กรอกรหัสผ่านใหม่และยืนยัน → กด "ตั้งรหัสผ่านใหม่"
   - **Backend:** `POST /api/auth/reset-password` (body: `{ token, newPassword }`) → ตรวจสอบ token และหมดอายุ → อัปเดต `password_hash` ล้าง token

**ข้อกำหนด:** ต้องรัน migration `009_add_reset_password_to_profiles.sql` (เพิ่มคอลัมน์ `reset_password_token`, `reset_password_expires_at` ใน `profiles`) และตั้งค่า SMTP ใน backend `.env` เพื่อส่งอีเมลรีเซ็ตรหัสผ่าน ตั้ง `FRONTEND_BASE_URL` เป็น URL หน้า Frontend สำหรับลิงก์ในอีเมล (เช่น `http://localhost:5173` หรือ `https://yourdomain.com`)

---

## 5. การเปลี่ยนสิทธิ์หรือยกเลิกสิทธิ์ (หลังกำหนดสิทธิ์แล้ว)

- **Backend มี API อยู่แล้ว:**
  - **เพิ่มสิทธิ์:** `POST /api/users/:userId/roles` (body: `{ role, posTaxId? }`) — Admin เท่านั้น
  - **ยกเลิกสิทธิ์ (ลบ role):** `DELETE /api/users/:userId/roles` (body: `{ role }`) — Admin เท่านั้น
- **Frontend (หลังอัปเดต):**
  - ในหน้า Admin → แท็บ "จัดการผู้ใช้และสิทธิ์" มีปุ่ม **"เปลี่ยนสิทธิ์"** สำหรับ **เพิ่ม** role (เลือก role + ร้านค้า ถ้าเป็น store_owner)
  - มีปุ่ม **"ลบ"** ข้างแต่ละสิทธิ์ (Badge) เพื่อ **ยกเลิกสิทธิ์นั้น** — เรียก `removeUserRole` แล้วรีเฟรชรายการ

ดังนั้น **สามารถเปลี่ยนหรือยกเลิกสิทธิ์ที่กำหนดแล้วได้** โดยใช้ปุ่ม "ลบ" ข้างสิทธิ์ที่ต้องการยกเลิก และใช้ "เปลี่ยนสิทธิ์" เพื่อเพิ่มสิทธิ์ใหม่ (เช่น เปลี่ยนจาก store_owner ร้าน A เป็น store_owner ร้าน B ได้โดยลบ role เดิมแล้วเพิ่ม role ใหม่พร้อม posTaxId ที่ต้องการ)

---

## 6. สรุป Checklist สำหรับผู้ดูแลระบบ

- [ ] ตั้งค่า SMTP ใน `backend/.env` เพื่อส่งอีเมลยืนยันหลังสมัคร (ถ้าไม่ตั้ง ผู้สมัครจะไม่ได้รับลิงก์; ใช้การอนุมัติโดยตรงแทน แล้วผู้ใช้จะล็อกอินได้หลังอนุมัติ)
- [ ] หลังผู้ใช้สมัครและ (ถ้ามี) ยืนยันอีเมล → ไปที่ Admin → รายการรออนุมัติ → อนุมัติ
- [ ] หลังอนุมัติ ผู้สมัครล็อกอินด้วย **อีเมลและรหัสผ่าน** ได้ทันที
- [ ] การผูก LINE: ผู้ใช้ล็อกอินด้วยอีเมล → เปิด Dashboard ผ่าน LINE → กด "ผูกบัญชี LINE"
- [ ] การเปลี่ยน/ยกเลิกสิทธิ์: ใช้ปุ่ม "ลบ" ข้าง role และ "เปลี่ยนสิทธิ์" เพื่อเพิ่ม role ใหม่
- [ ] ลืมรหัสผ่าน: ใช้ลิงก์ "ลืมรหัสผ่าน?" ที่หน้าเข้าสู่ระบบ → กรอกอีเมล → รับลิงก์ทางอีเมล (ต้องตั้ง SMTP และ FRONTEND_BASE_URL ใน backend/.env)

---

**อัปเดตล่าสุด:** 2026-01-23
