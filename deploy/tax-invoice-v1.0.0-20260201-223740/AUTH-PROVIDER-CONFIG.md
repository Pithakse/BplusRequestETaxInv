# คู่มือตั้งค่า Auth Provider (LINE, Email และอื่นๆ)

เอกสารนี้อธิบายวิธีตั้งค่า **Provider การเข้าสู่ระบบ** เช่น Email (อีเมล/รหัสผ่าน) และ LINE (LIFF) ให้แสดงหรือซ่อนตามที่ต้องการ

---

## สรุปภาพรวม

| Provider | คำอธิบาย | ใช้ที่ |
|----------|----------|--------|
| **email** | เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน (สมัครสมาชิก + เข้าสู่ระบบ) | หน้า /auth |
| **line** | เข้าสู่ระบบด้วย LINE (ต้องผูกบัญชี LINE กับบัญชีอีเมลก่อน ครั้งแรก) | หน้า /auth และ Admin (ผูก LINE) |

- หน้า **เข้าสู่ระบบ (/auth)** จะแสดงเฉพาะวิธีที่เปิดไว้ (เช่น เฉพาะ Email หรือทั้ง Email + LINE)
- **LINE Login** ใช้ได้หลังจากผูกบัญชี LINE กับบัญชีอีเมลแล้ว (เข้าสู่ระบบด้วยอีเมล → ไปที่ Admin → ผูกบัญชี LINE)

---

## 1. การตั้งค่า Backend

### ตัวแปรใน `.env` (backend)

| ตัวแปร | ความหมาย | ค่าเริ่มต้น |
|--------|----------|-------------|
| `AUTH_PROVIDERS` | รายการ provider ที่เปิดใช้ คั่นด้วย comma | `email` |
| `LIFF_CHANNEL_ID` | Channel ID ของ LIFF app (จาก LINE Developers) ใช้ตรวจ id_token | ไม่ตั้ง = ไม่ใช้ LINE login |

### ตัวอย่าง

**ใช้เฉพาะอีเมล (ค่าเริ่มต้น):**
```env
AUTH_PROVIDERS=email
```

**ใช้ทั้งอีเมลและ LINE:**
```env
AUTH_PROVIDERS=email,line
LIFF_CHANNEL_ID=1234567890-abcd
```

**ใช้เฉพาะ LINE (ไม่แสดงฟอร์มอีเมล):**
```env
AUTH_PROVIDERS=line
LIFF_CHANNEL_ID=1234567890-abcd
```

หมายเหตุ: ชื่อ provider ใช้ตัวเล็กเท่านั้น (`email`, `line`)

---

## 2. การตั้งค่า Frontend (LIFF)

เมื่อใช้ provider **line** ต้องตั้งค่า LIFF ใน Frontend ด้วย (สำหรับปุ่ม "เข้าสู่ระบบด้วย LINE" และ "ผูกบัญชี LINE")

| ตัวแปร | ความหมาย |
|--------|----------|
| `VITE_LIFF_ID` | LIFF ID ของแอป (จาก LINE Developers Console) |

**ตัวอย่าง (`frontend/.env`):**
```env
VITE_LIFF_ID=1234567890-abcd
```

ค่า `VITE_LIFF_ID` ควรตรงกับ Channel ที่ใช้ใน Backend (`LIFF_CHANNEL_ID`)  
ถ้า Backend ส่งค่า `liffId` มาจาก `GET /api/auth/config` หน้า Auth จะใช้ค่านั้น ไม่จำเป็นต้องมี `VITE_LIFF_ID` ก็ได้ (แต่ถ้ามีจะใช้เป็น fallback)

---

## 3. ขั้นตอนการเปิดใช้ LINE Login

### 3.1 สร้าง LIFF app และได้ Channel ID

1. เข้า [LINE Developers Console](https://developers.line.biz/)
2. สร้าง Provider และ Channel ประเภท **LIFF**
3. เก็บค่า **Channel ID** (ใช้เป็น `LIFF_CHANNEL_ID` ใน Backend และ LIFF ID ใน Frontend)
4. ตั้ง Endpoint URL ของ LIFF ให้ชี้ไปที่ URL หน้าแอปของคุณ (เช่น `https://your-domain.com/` หรือ `https://your-domain.com/auth`)

### 3.2 ตั้งค่า Backend

ใน `backend/.env`:

```env
AUTH_PROVIDERS=email,line
LIFF_CHANNEL_ID=ใส่_Channel_ID_จาก_LINE
```

จากนั้นรัน migration เพื่อเพิ่มคอลัมน์ `line_user_id` ในตาราง `profiles` (ถ้ายังไม่ได้รัน):

```bash
cd backend
npm run migrate
```

### 3.3 ตั้งค่า Frontend

ใน `frontend/.env`:

```env
VITE_LIFF_ID=ใส่_LIFF_ID_หรือ_Channel_ID
```

แล้ว build ใหม่:

```bash
cd frontend
npm run build
```

### 3.4 การผูกบัญชี LINE (ครั้งแรก)

1. ผู้ใช้ **สมัครสมาชิก/เข้าสู่ระบบด้วยอีเมล** ตามปกติ
2. หลังเข้าสู่ระบบ ไปที่ **Admin** → แท็บ Dashboard
3. จะเห็นการ์ด **"ผูกบัญชี LINE"**
4. **เปิดหน้า Admin ในแอป LINE** (เช่น เปิดลิงก์ LIFF ใน LINE)
5. กดปุ่ม **"ผูกบัญชี LINE"** → ระบบจะยิง LINE id_token ไปที่ Backend เพื่อผูกกับบัญชีปัจจุบัน
6. ครั้งถัดไปสามารถกด **"เข้าสู่ระบบด้วย LINE"** ที่หน้า /auth ได้เลย (ไม่ต้องใส่อีเมล/รหัสผ่าน)

---

## 4. API ที่เกี่ยวข้อง

| Method | Path | คำอธิบาย |
|--------|------|----------|
| GET | `/api/auth/config` | ดึงรายการ provider และ `liffId` (ไม่ต้องส่ง token) |
| POST | `/api/auth/login` | เข้าสู่ระบบด้วยอีเมล/รหัสผ่าน |
| POST | `/api/auth/login/line` | เข้าสู่ระบบด้วย LINE id_token |
| POST | `/api/auth/link-line` | ผูก LINE กับบัญชีปัจจุบัน (ต้องส่ง Authorization: Bearer &lt;accessToken&gt;) |

---

## 5. โครงสร้าง Database (LINE)

Migration `005_add_line_user_id_to_profiles.sql` จะเพิ่มคอลัมน์ในตาราง `profiles`:

- `line_user_id` (NVARCHAR(255), NULL) – เก็บ LINE User ID หลังผูกบัญชี
- Unique index บน `line_user_id` เพื่อไม่ให้ LINE account หนึ่งผูกกับหลายบัญชี

---

## 6. การเพิ่ม Provider อื่นในอนาคต

ถ้าต้องการเพิ่ม provider อื่น (เช่น Google, Facebook):

1. **Backend**
   - เพิ่มชื่อใน `AUTH_PROVIDERS` (เช่น `email,line,google`)
   - เพิ่ม route เช่น `POST /api/auth/login/google` ที่รับ token แล้วตรวจกับ Google API และสร้าง/หา profile แล้วคืน JWT
   - (ถ้าต้องการ) เพิ่มคอลัมน์ใน `profiles` เช่น `google_user_id`

2. **Frontend**
   - ใน `Auth.tsx` อ่าน `authConfig.providers` แล้วแสดงปุ่ม "เข้าสู่ระบบด้วย Google" เมื่อมี `google`
   - ปุ่มจะเรียก SDK หรือ OAuth flow แล้วส่ง token ไปที่ `POST /api/auth/login/google`

โครงสร้างปัจจุบันออกแบบให้ขยาย provider ได้โดยไม่กระทบ Email และ LINE ที่มีอยู่

---

## 7. สรุป Checklist

- [ ] Backend: ตั้ง `AUTH_PROVIDERS` และ (ถ้าใช้ LINE) `LIFF_CHANNEL_ID` ใน `.env`
- [ ] Backend: รัน `npm run migrate` เพื่อเพิ่ม `line_user_id` ใน `profiles`
- [ ] Frontend: ตั้ง `VITE_LIFF_ID` ใน `.env` (ถ้าใช้ LINE) แล้ว build ใหม่
- [ ] LINE Developers: สร้าง LIFF app และตั้ง Endpoint URL
- [ ] ผู้ใช้: เข้าสู่ระบบด้วยอีเมลครั้งแรก → เปิด Admin ใน LINE → กด "ผูกบัญชี LINE"
- [ ] ครั้งถัดไป: เลือก "เข้าสู่ระบบด้วย LINE" ได้ที่หน้า /auth

---

**อัปเดตล่าสุด:** ตามโค้ดในโปรเจกต์ ณ วันที่จัดทำคู่มือ
