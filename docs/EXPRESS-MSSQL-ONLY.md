# ระบบใช้ Express + MSSQL เท่านั้น (ไม่มี Edge / Supabase)

## สรุป

ระบบ Tax Invoice ปัจจุบัน **พร้อมใช้งานด้วย Express + MSSQL เท่านั้น** โดยไม่ต้องใช้ Supabase หรือ Edge Functions

- **Frontend**: เรียก Backend ผ่าน REST API (`VITE_API_BASE_URL`) เท่านั้น  
- **Backend**: Express.js + MSSQL เท่านั้น  
- **Auth**: ใช้ `/api/auth/login`, `/api/auth/refresh`, Bearer token ผ่าน Express  

---

## การตั้งค่า Frontend

- **ไม่ต้องตั้ง** `VITE_USE_SUPABASE` (หรือเว้นว่าง / ไม่ตั้ง = `false`)  
  → ระบบจะใช้ **APIAdapter** และ **APIAuthAdapter** (เรียก Express backend เท่านั้น)

- **ต้องตั้ง** `VITE_API_BASE_URL` ให้ชี้ไปที่ Backend จริง  
  - ตัวอย่าง: `http://localhost:3001` (พัฒนา) หรือ `https://your-api-server.com` (production)

---

## สิ่งที่ยังอยู่ใน Repo แต่ไม่ถูกใช้เมื่อรันแบบ Express+MSSQL

ไฟล์/โฟลเดอร์ต่อไปนี้ **ยังมีอยู่** ในโปรเจกต์ แต่ **จะไม่ถูกโหลดหรือเรียกใช้** ถ้าไม่ตั้ง `VITE_USE_SUPABASE='true'`:

- `frontend/src/adapters/supabase-adapter.ts`
- `frontend/src/adapters/auth-adapter.ts` (คลาส `SupabaseAuthAdapter` เท่านั้น ที่ใช้ Supabase)
- `frontend/src/integrations/supabase/`
- `frontend/src/lib/supabase-anon.ts`

เมื่อรันแบบปกติ (ไม่ตั้ง `VITE_USE_SUPABASE`):

- `api-config.ts` จะใช้ `APIAdapter` และ `APIAuthAdapter` เท่านั้น  
- ทุก request ไปที่ `${VITE_API_BASE_URL}/api/...` (Express)  
- ไม่มีการเรียก Supabase หรือ Edge Functions

---

## การตรวจสอบว่าใช้ Express + MSSQL

1. **Frontend**  
   - เปิด DevTools → Network  
   - ตรวจว่า request ไปที่ `VITE_API_BASE_URL` (เช่น `http://localhost:3001/api/...`)  
   - ไม่มี request ไปที่ `supabase.co` หรือ Edge Functions

2. **Backend**  
   - ใช้เฉพาะ Express + MSSQL (ไม่มีโค้ด Supabase ใน `backend/`)

3. **Environment**  
   - ไม่ตั้ง `VITE_USE_SUPABASE='true'`  
   - ตั้ง `VITE_API_BASE_URL` ให้ตรงกับ Backend จริง

---

## API Documentation ในแอป

หน้า **API Documentation** (/api-docs) แสดงเฉพาะ **REST API (Express + MSSQL)** แล้ว:

- Authentication: `POST /api/auth/login`, `POST /api/auth/refresh`  
- REST API: Base URL = `VITE_API_BASE_URL` (เช่น `http://localhost:3001/api`)  
- Database: อ้างอิง MSSQL schema (docs/mssql-schema.sql)

ไม่มี Supabase URL หรือ Edge Functions ในหน้านี้แล้ว

---

**อัปเดตล่าสุด:** 2026-01-28
