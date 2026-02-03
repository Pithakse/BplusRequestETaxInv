# โปรโตคอลควบคุมและทดสอบทีละขั้น (ก่อนและหลัง Refactor)

ใช้ร่วมกับ **Clean Architecture Refactor** (`docs/CLEAN-ARCHITECTURE-PROPOSAL.md`) เพื่อควบคุมและทดสอบทีละขั้นก่อนและหลังการ refactor แต่ละจุด

**เวอร์ชัน:** 1.0  
**อัปเดต:** 2026-02-01

---

## สารบัญ

1. [หลักการควบคุม](#1-หลักการควบคุม)
2. [ขั้นตอนก่อน Refactor (Baseline)](#2-ขั้นตอนก่อน-refactor-baseline)
3. [ขั้นตอนหลัง Refactor (Verification)](#3-ขั้นตอนหลัง-refactor-verification)
4. [ชุดทดสอบต่อ Flow / Endpoint](#4-ชุดทดสอบต่อ-flow--endpoint)
5. [Checklist ควบคุม Phase](#5-checklist-ควบคุม-phase)
6. [เมื่อเกิด Regression](#6-เมื่อเกิด-regression)

---

## 1. หลักการควบคุม

| หลักการ | รายละเอียด |
|---------|-------------|
| **ทีละขั้น** | Refactor แค่ **หนึ่ง flow หรือหนึ่ง endpoint** ต่อครั้ง แล้วรันทดสอบก่อนค่อยทำขั้นถัดไป |
| **Baseline ก่อน** | ก่อนแก้โค้ด ต้องมี **ผลทดสอบของพฤติกรรมปัจจุบัน** (manual หรือ script) เป็น baseline |
| **Verify หลัง** | หลังแก้ โค้ด ต้องรัน **ชุดทดสอบเดิม** แล้วเปรียบกับ baseline — ผ่านถึงค่อย commit |
| **Rollback ได้** | ใช้ branch แยก หรือ commit แยก เพื่อ revert ได้ทันทีถ้าพัง |
| **Build + Test ผ่าน** | ทุกขั้นต้อง `npm run build` (FE/BE) ผ่าน และรัน test (ถ้ามี) ผ่าน |

---

## 2. ขั้นตอนก่อน Refactor (Baseline)

ทำ **ก่อน** ลงมือ refactor แต่ละจุด (เช่น หนึ่ง route, หนึ่ง use case, หนึ่ง service)

### 2.1 กำหนดขอบเขต

- เขียนลงว่า **จะ refactor อะไร** (ชื่อไฟล์, flow หรือ endpoint)
- ตัวอย่าง: "จะ refactor Admin Setup: ย้าย logic จาก `admin.routes.js` ไป use case + repository"

### 2.2 บันทึก Baseline

เลือกอย่างน้อยหนึ่งแบบ:

| วิธี | ใช้เมื่อไหร่ | วิธีทำ |
|------|----------------|--------|
| **Manual test script** | ทุก flow ที่ refactor | เขียนขั้นตอนทดสอบเป็นข้อ (ดูหัวข้อ 4) แล้วรันด้วยมือ บันทึกผล (ผ่าน/ไม่ผ่าน, ข้อความ error ถ้ามี) |
| **API snapshot** | Backend endpoint ที่ refactor | เรียก API (curl/Postman) บันทึก request + response (status, body สำคัญ) เก็บเป็นไฟล์หรือ note |
| **E2E / Integration test** | มี test อยู่แล้ว | รัน test suite ที่ครอบคลุม flow นั้น บันทึกผล (ผ่าน หรือรายการ fail) |

### 2.3 Build และ Test ปัจจุบัน

```bash
# Frontend
cd frontend && npm run build

# Backend
cd backend && npm run build   # หรือ node ตรวจสอบว่า start ได้
```

บันทึกว่า **build ผ่าน** และถ้ามี unit/integration test ให้ **รันผ่าน** ก่อน refactor

### 2.4 จุด Rollback

- สร้าง **branch** (เช่น `refactor/admin-setup-use-case`) หรือ
- **Commit** โค้ดปัจจุบันแล้วค่อย refactor ใน commit ถัดไป  

ถ้าพัง จะได้ revert หรือ checkout กลับได้ทันที

---

## 3. ขั้นตอนหลัง Refactor (Verification)

ทำ **หลัง** แก้โค้ดในแต่ละขั้น

### 3.1 Build

```bash
cd frontend && npm run build
cd backend  && npm start      # ตรวจว่า start ได้ แล้ว Ctrl+C
```

ต้อง **ผ่าน** ถึงจะถือว่าขั้นนี้ใช้ได้

### 3.2 รันชุดทดสอบเดิม (เทียบกับ Baseline)

- รัน **manual test script** หรือ **API call** หรือ **E2E/Integration test** ชุดเดียวกับที่ทำในขั้น 2.2
- เปรียบผลกับ baseline:
  - **พฤติกรรมเหมือนเดิม** (status, ข้อมูลสำคัญ, ข้อความ error ตรงกัน) → ผ่าน
  - **ต่างจากเดิม** โดยไม่ตั้งใจ (เช่น 500 แทน 403, ข้อมูลหาย) → ไม่ผ่าน, แก้หรือ revert

### 3.3 ไม่ผ่านแล้วทำอย่างไร

- **ไม่แก้ต่อยาว** — revert / checkout กลับไปสถานะก่อน refactor
- แก้ใหม่โดยทำ **ขั้นเล็กลง** (เช่น แก้แค่หนึ่งฟังก์ชันใน route ก่อน แล้วค่อยย้ายไป use case)

### 3.4 ผ่านแล้ว

- **Commit** พร้อมข้อความชัดเจน (เช่น "refactor: Admin Setup to use case + repository")
- ไปขั้นถัดไปได้

---

## 4. ชุดทดสอบต่อ Flow / Endpoint

ใช้เป็น **manual test script** หรือ checklist สำหรับบันทึก baseline และ verification

### 4.1 Admin Setup (Backend)

| # | ขั้นตอน | ผลที่คาด (Baseline) | หลัง Refactor (ผ่าน/ไม่ผ่าน) |
|---|---------|----------------------|------------------------------|
| 1 | `GET /api/admin/check` เมื่อยังไม่มี admin | `200`, `{ "adminExists": false }` | |
| 2 | `POST /api/admin/setup` ด้วย `{ "email", "password", "fullName" }` ถูกต้อง | `200`, `{ "userId": "..." }` | |
| 3 | `GET /api/admin/check` อีกครั้ง | `200`, `{ "adminExists": true }` | |
| 4 | `POST /api/admin/setup` ซ้ำ (admin มีแล้ว) | `403`, RFC7807 ระบุ admin exists | |
| 5 | `POST /api/admin/setup` ด้วย email ซ้ำกับ user ที่มีอยู่ | `409`, RFC7807 ระบุ email exists | |

### 4.2 สร้าง Invoice Request (Frontend + Backend)

| # | ขั้นตอน | ผลที่คาด (Baseline) | หลัง Refactor (ผ่าน/ไม่ผ่าน) |
|---|---------|----------------------|------------------------------|
| 1 | เปิดหน้าแรก เลือกขอใบกำกับภาษีเต็มรูป | แสดงฟอร์ม step 1 | |
| 2 | กรอกข้อมูลใบกำกับอย่างย่อ (เลขที่, วันที่, ยอด, เลขผู้เสียภาษีร้าน, สาขา) ที่มีในระบบ | กด "ตรวจสอบและดำเนินการต่อ" ได้ | |
| 3 | กรอกข้อมูลผู้ซื้อ (บุคคลธรรมดา/นิติบุคคล) แล้วกดถัดไป | แสดง step 3 ตรวจสอบ | |
| 4 | กดยืนยันและบันทึก | แสดงหน้าสำเร็จ / ได้ request id | |
| 5 | สแกน QR (หรือเปิดลิงก์) ซ้ำด้วยข้อมูลเดิม | แสดง "กำลังดำเนินการ" หรือลิงก์ดาวน์โหลด (ตามสถานะ) | |

### 4.3 Auth Login (Backend + Frontend)

| # | ขั้นตอน | ผลที่คาด (Baseline) | หลัง Refactor (ผ่าน/ไม่ผ่าน) |
|---|---------|----------------------|------------------------------|
| 1 | `POST /api/auth/login` ด้วย email+password ถูกต้อง (user อนุมัติแล้ว) | `200`, `{ "accessToken", "user", ... }` | |
| 2 | `POST /api/auth/login` ผิด password | `401`, RFC7807 | |
| 3 | หน้า `/auth` ล็อกอินด้วยบัญชีที่อนุมัติแล้ว | เข้า `/admin` ได้ | |

### 4.4 API Endpoints อื่น (Backend) — ใช้เมื่อ refactor route นั้น

- **GET /api/invoice-requests** (มี token, filter ได้) → 200, array + pagination
- **GET /api/pos-stores** (มี token) → 200, รายการร้าน
- **GET /api/short-invoices/status** (query params) → 200, `{ exists, requestType, status, ... }`

วิธี baseline: เรียกด้วย curl/Postman บันทึก **method, URL, body (ถ้ามี), response status, ส่วนสำคัญของ body** เก็บไว้แล้วหลัง refactor เรียกซ้ำ เปรียบผล

---

## 5. Checklist ควบคุม Phase

ใช้กับแต่ละ **Phase** ตาม `CLEAN-ARCHITECTURE-PROPOSAL.md`

### Phase 1: เตรียมความพร้อม

- [ ] กำหนดขอบเขต: สร้างโฟลเดอร์/ไฟล์อะไร (domain/entities, application/ports ฯลฯ)
- [ ] Branch หรือ commit ก่อนเริ่ม
- [ ] Frontend: สร้าง `domain/entities` + re-export จาก `types/invoice.ts` (ไม่ลบ path เดิม)
- [ ] รัน `npm run build` (frontend) ผ่าน
- [ ] Backend: สร้างโฟลเดอร์ domain, application (ไม่เปลี่ยน route)
- [ ] รัน backend start ได้
- [ ] ไม่มีไฟล์เดิมเปลี่ยนการทำงาน (ไม่ต้องรัน flow เต็ม แค่ build/start)

### Phase 2: แยก Use Case ชัดหนึ่ง flow

- [ ] เลือก flow (เช่น Admin Setup)
- [ ] **ก่อน refactor:** บันทึก baseline ตามหัวข้อ 2 และ 4 (manual test หรือ API snapshot)
- [ ] Branch/commit
- [ ] Refactor: สร้าง use case + repository interface + adapter แล้วให้ route เรียก use case
- [ ] **หลัง refactor:** รัน build (FE+BE) ผ่าน
- [ ] รันชุดทดสอบเดิม เปรียบกับ baseline — ผ่าน
- [ ] Commit

### Phase 3: ขยาย flow อื่น + Repository

- [ ] เลือก **หนึ่ง** route หรือหนึ่ง flow
- [ ] บันทึก baseline สำหรับ route/flow นั้น
- [ ] Branch/commit
- [ ] ย้าย logic ไป use case + repository แล้ว route เรียก use case
- [ ] Build + ชุดทดสอบเดิม ผ่าน
- [ ] Commit แล้วทำ route/flow ถัดไปซ้ำ

### Phase 4: จัดโฟลเดอร์และ Dependency

- [ ] เลือกโฟลเดอร์ที่จะย้าย (ทีละโฟลเดอร์)
- [ ] Build ก่อนย้าย ผ่าน
- [ ] ย้ายไฟล์ + อัปเดต import
- [ ] Build หลังย้าย ผ่าน
- [ ] รันชุดทดสอบที่เกี่ยวข้อง (หรือ full manual) ผ่าน
- [ ] ตั้ง lint (warning ก่อน) กันวงในไม่ให้ import วงนอก

---

## 6. เมื่อเกิด Regression

| สถานการณ์ | การดำเนินการ |
|-----------|----------------|
| Build fail | แก้ให้ build ผ่านก่อน ไม่เพิ่ม refactor ต่อ |
| ชุดทดสอบ / manual test ไม่ตรง baseline | ถ้าไม่มั่นใจว่าแก้ถูกในเวลาสั้น ๆ ให้ **revert** แล้วทำใหม่ทีละขั้นเล็กกว่า |
| พฤติกรรมผิดใน flow อื่น | ตรวจว่า refactor ล่าสุดกระทบไฟล์ร่วมหรือไม่; revert การเปลี่ยนล่าสุด แล้วแยกขอบเขตให้ชัด |
| ข้อมูลผิดใน DB | ตรวจ transaction และลำดับการ insert/update ใน use case และ repository; revert ถ้าจำเป็น แล้วเพิ่ม test หรือ baseline ให้ชัดก่อน refactor ใหม่ |

---

## สรุปสั้น ๆ

- **ควบคุม:** ทำทีละขั้น, กำหนดขอบเขต, ใช้ branch/commit เพื่อ rollback ได้
- **ก่อน refactor:** บันทึก baseline (manual script / API snapshot / test), build ผ่าน, มีจุด revert
- **หลัง refactor:** build ผ่าน, รันชุดทดสอบเดิม เปรียบกับ baseline, ผ่านถึง commit
- **ชุดทดสอบ:** ใช้หัวข้อ 4 เป็น checklist ต่อ flow/endpoint; เรียก API หรือทดสอบบน UI ตามที่ refactor

ถ้าทำตามโปรโตคอลนี้ จะ **ควบคุมและทดสอบทีละขั้นก่อนและหลัง Refactor** ได้ชัดเจน และลดโอกาสให้ระบบพังโดยไม่รู้ตัว

---

**เอกสารที่เกี่ยวข้อง**

- `docs/CLEAN-ARCHITECTURE-PROPOSAL.md` — แนวทาง Refactor และความเสี่ยงต่อ Phase
- `docs/TESTING-GUIDE.md` — คู่มือการทดสอบระบบโดยรวม
