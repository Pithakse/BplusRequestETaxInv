# การระบุ Frontend Source ที่ใช้จริง

## สรุปผลตรวจสอบ

โปรเจกต์มี **Frontend ชุดเดียว** ที่ใช้จริง: **`frontend/`**

| ตำแหน่ง | สถานะ |
|--------|-------|
| **`frontend/`** | ✅ **ใช้จริง** — ทั้งเมื่อรันจาก `cd frontend` และเมื่อรัน `npm run dev` จาก root |
| **`_archive/root-frontend-duplicate/`** | สำเนาเก่าที่ย้ายไปเก็บแล้ว (เดิมอยู่ที่ root) |

---

## รายละเอียด

### 1. Frontend ที่ใช้จริง: `frontend/`

- **README.md** บอกให้ `cd frontend` ก่อน `npm run dev`
- **scripts/build-frontend-binary.ps1** และ **build-all-binaries.ps1** ใช้ `frontend/` เท่านั้น
- มีไฟล์ครบกว่า เช่น `TouristRefundDetailDialog.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx`, `profile.service.ts`
- Admin ใช้ Side Menu แล้ว

### 2. Frontend ที่ root: โฟลเดอร์ `src/` + config ที่ root

- มี `index.html`, `vite.config.ts`, `package.json`, `tailwind.config.ts`, `tsconfig*.json` ที่ root
- ถ้ารัน `npm run dev` จาก **root โปรเจกต์** (ไม่ cd frontend) จะใช้ชุดนี้
- โครงสร้างเก่ากว่า ไม่มี TouristRefundDetailDialog, ForgotPassword, ResetPassword, profile.service
- Admin ใช้ Side Menu (แก้ไขแล้ว) แต่โครงสร้างโดยรวมไม่เทียบเท่า frontend/

---

## การแก้ไขที่ดำเนินการแล้ว

- ย้าย `src/`, `index.html`, `vite.config.ts`, `tailwind.config.ts`, `tsconfig*.json`, `components.json`, `public/` ที่ root ไปยัง **`_archive/root-frontend-duplicate/`**
- ปรับ root `package.json` ให้ `npm run dev`, `build`, `lint`, `preview` ส่งต่อไปยัง `frontend/`

ดังนั้น ไม่ว่าจะรันจาก root หรือจาก `frontend/` จะได้จอภาพ Admin ชุดเดียวกันเสมอ

---

## สรุป

- **จอภาพ Admin ที่ใช้จริง:** มาจาก **`frontend/src/pages/Admin.tsx`** เสมอ
- **วิธีรัน:** `cd frontend` แล้ว `npm run dev` หรือรัน `npm run dev` จาก root ก็ได้ (จะส่งต่อไปยัง frontend อัตโนมัติ)
