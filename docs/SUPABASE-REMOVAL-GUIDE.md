# แนวทางทยอยเอา Code ที่เกี่ยวกับ Supabase ออก

**คำถาม:** หากจะเริ่มจากทยอยเอา code ที่เกี่ยวกับ Supabase ออกให้หมด คุณว่าดีหรือไม่  

**คำตอบ:** **ดี** — เหมาะเป็นจุดเริ่มต้นก่อน Refactor เป็น Clean Architecture

---

## 1. ทำไมถึงดี

| ประโยชน์ | รายละเอียด |
|----------|-------------|
| **โฟกัสเส้นทางเดียว** | ตอนนี้ระบบใช้ Express + MSSQL เท่านั้นอยู่แล้ว การเก็บ code/โฟลเดอร์ที่เกี่ยวกับ Supabase ไว้ไม่มีผลต่อการรัน แต่ทำให้ codebase ใหญ่และอ่านยาก |
| **ลดความสับสน** | คนใหม่หรือคนดูแลจะไม่ต้องคิดว่า "มีสองโหมดหรือเปล่า" และไม่ต้อง maintain สองเส้นทาง |
| **เตรียม Refactor** | ก่อนย้ายไป Clean Architecture การลด dead code และ branch ที่ไม่ใช้จะทำให้ refactor ง่ายขึ้น — แก้แค่เส้นทางที่ใช้จริง |
| **ความเสี่ยงต่ำ** | ไม่ได้เปลี่ยน business logic แค่ลบ/ย่อสิ่งที่ไม่ได้รันอยู่แล้ว ถ้าทำทีละขั้นและทดสอบ จะพังน้อย |

---

## 2. สถานะปัจจุบัน (ที่ตรวจแล้ว)

- **Frontend**
  - **ไม่มี** package `@supabase/*` ใน `package.json`
  - **ไม่มี** ไฟล์ `supabase-adapter.ts` ใน `src/adapters` (มีแค่ api-adapter, auth-adapter)
  - **api-config.ts**: ใช้ `APIAdapter` และ `APIAuthAdapter` เท่านั้น, `isApiMode = true` (hardcoded)
  - ที่เหลือคือ **dead code**: การเช็ค `if (!isApiMode)` ใน services (branch ไม่เคยรัน) และการ import `isApiMode` ในบางที่
- **Backend**
  - ใช้ Express + MSSQL เท่านั้น **ไม่มี** Supabase
- **โฟลเดอร์ `supabase/`** (ที่ root)
  - มี Edge Functions และ migrations — **ไม่ได้ใช้** เมื่อรันโหมด Express + MSSQL

---

## 3. สิ่งที่ควรทยอยเอาออก (และลำดับที่แนะนำ)

### ขั้น 1: Frontend — ลบ dead branch และการอ้าง isApiMode (ความเสี่ยงต่ำมาก)

| ไฟล์ | การดำเนินการ |
|------|----------------|
| `src/lib/api-config.ts` | ลบ `export const isApiMode = true` (และไม่ export isApiMode อีก) |
| `src/services/auth.service.ts` | ลบ `import { isApiMode }`; ลบ block `if (!isApiMode) { return ... }` ใน getAuthConfig, requestPasswordReset, resetPassword — เหลือแค่ logic ที่เรียก API |
| `src/services/admin.service.ts` | ลบ `import { isApiMode }`; ลบ block `if (!isApiMode) { return ... }` ใน setupFirstAdmin |
| `src/pages/AdminSetup.tsx` | ลบ `import { isApiMode } from '@/lib/api-config'` (ไม่ได้ใช้ใน component) |

**หลังขั้น 1:** รัน `npm run build` (frontend) และทดสอบ flow: Login, Admin Setup, Forgot/Reset password ว่าทำงานเหมือนเดิม

---

### ขั้น 2: เอกสารและ comment (ไม่กระทบการรัน)

| รายการ | การดำเนินการ |
|--------|----------------|
| `frontend/README.md` | ลบหรือย่อประโยคที่บอก "ถ้าตั้ง VITE_USE_SUPABASE='true' ระบบจะใช้ Supabase (โหมดเก่า)" — ให้ชัดว่าใช้ Express + MSSQL เท่านั้น |
| `frontend/src/adapters/auth-adapter.ts` | comment บรรทัดแรก อาจย่อเป็น "REST API Auth (Express + MSSQL)." |
| `frontend/src/lib/api-config.ts` | comment อาจย่อเป็น "REST API (Express + MSSQL) only." |
| `frontend/src/pages/ApiDocs.tsx` | comment อยู่ได้ หรือย่อเป็น "REST API (Express + MSSQL)." |
| เอกสารอื่นใน `docs/` ที่อ้าง VITE_USE_SUPABASE หรือโหมด Supabase | อัปเดตให้ชัดว่าใช้ Express + MSSQL เท่านั้น (หรือลบข้อความโหมดเก่า) |

---

### ขั้น 3: โฟลเดอร์ `supabase/` (ย้ายหรือลบ)

| ตัวเลือก | การดำเนินการ | หมายเหตุ |
|----------|----------------|----------|
| **ย้ายไปเก็บ** | ย้ายทั้งโฟลเดอร์ `supabase/` ไปไว้ใน `_archive/supabase-legacy/` | เก็บไว้เผื่ออ้างอิง migration / Edge Functions เก่า |
| **ลบ** | ลบโฟลเดอร์ `supabase/` | ถ้ามั่นใจว่าไม่ต้องอ้างอิงอีก |

แนะนำ **ย้ายไป _archive** ก่อน แล้วค่อยลบเมื่อไม่ใช้แล้ว

---

## 4. ควบคุมและทดสอบ (ตาม REFACTOR-CONTROL-AND-TEST-PROTOCOL)

- **ก่อนขั้น 1:** บันทึก baseline — รัน build ผ่าน, ทดสอบ Login, Admin Setup, Forgot/Reset password ว่าทำงานปกติ
- **หลังขั้น 1:** รัน build อีกครั้ง + ทดสอบ flow เดิม เปรียบกับ baseline — ผ่านถึง commit
- **ขั้น 2–3:** ไม่กระทบการรัน แค่ build ผ่านและอัปเดต doc/comment

ถ้าทำทีละขั้นและมี baseline/verification ตาม `docs/REFACTOR-CONTROL-AND-TEST-PROTOCOL.md` โอกาสพังจะน้อยมาก

---

## 5. สรุป

- **เริ่มจากทยอยเอา code ที่เกี่ยวกับ Supabase ออกให้หมด — ดี** และเหมาะเป็นจุดเริ่มต้นก่อน Refactor เป็น Clean Architecture  
- สิ่งที่ลบจริง ๆ ใน frontend คือ **dead branch** (`if (!isApiMode)`) และ **การอ้าง isApiMode**  
- โฟลเดอร์ `supabase/` ควร **ย้ายไป _archive** (หรือลบ) แล้วอัปเดตเอกสารให้ชัดว่าใช้ Express + MSSQL เท่านั้น

---

## 6. สถานะการดำเนินการ (อัปเดต)

| ขั้น | สถานะ | วันที่ |
|------|--------|--------|
| ขั้น 1: ลบ isApiMode และ dead branch (auth.service, admin.service, AdminSetup, api-config) | ✅ เสร็จ | 2026-02-01 |
| ขั้น 2: อัปเดต comment และ README (ลบข้อความโหมด Supabase) | ✅ เสร็จ | 2026-02-01 |
| ขั้น 3: ย้ายโฟลเดอร์ supabase/ ไป _archive | ✅ เสร็จ (ย้ายไป _archive/supabase-legacy/) | 2026-02-01 |

### โค้ด/โฟลเดอร์อื่นที่ตรวจแล้ว (ยังไม่ย้าย)

| รายการ | เหตุผล |
|--------|--------|
| **docs/backend/** | เป็น snapshot อ้างอิงสำหรับเอกสาร (README ระบุว่าโค้ดจริงอยู่ที่ `backend/`) — หลายเอกสารอ้าง path นี้ จึงเก็บไว้ |
| **deployxx/** | โฟลเดอร์ output การ deploy อีกชุด — ถ้าไม่ใช้แล้วสามารถย้ายไป _archive หรือลบได้เอง |
| **deploy/, delivery-package/** | output จากสคริปต์ deploy/delivery — ใช้ส่งมอบ ไม่ย้าย |

**เอกสารที่เกี่ยวข้อง**

- `docs/REFACTOR-CONTROL-AND-TEST-PROTOCOL.md` — ควบคุมและทดสอบทีละขั้นก่อน/หลัง refactor
- `docs/CLEAN-ARCHITECTURE-PROPOSAL.md` — แนวทาง Refactor เป็น Clean Architecture
