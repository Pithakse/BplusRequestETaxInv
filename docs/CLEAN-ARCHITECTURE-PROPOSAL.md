# วิเคราะห์โครงสร้างปัจจุบัน และแนวทาง Refactor เป็น Clean Architecture

**เวอร์ชัน:** 1.0  
**อัปเดต:** 2026-02-01

---

## สารบัญ

1. [ภาพรวม Clean Architecture](#1-ภาพรวม-clean-architecture)
2. [วิเคราะห์โครงสร้างปัจจุบัน](#2-วิเคราะห์โครงสร้างปัจจุบัน)
3. [จุดที่ควรปรับ (Pain Points)](#3-จุดที่ควรปรับ-pain-points)
4. [โครงสร้างที่เสนอ (Clean Architecture)](#4-โครงสร้างที่เสนอ-clean-architecture)
5. [แนวทาง Refactor แบบ Incremental](#5-แนวทาง-refactor-แบบ-incremental)
6. [ความเสี่ยงต่อ Phase และการลดความเสี่ยง](#6-ความเสี่ยงต่อ-phase-และการลดความเสี่ยง)
7. [สรุปและลำดับความสำคัญ](#7-สรุปและลำดับความสำคัญ)

---

## 1. ภาพรวม Clean Architecture

Clean Architecture (Uncle Bob) แบ่งระบบเป็น **วงชั้น (layers)** โดยกฎการอ้างอิง (Dependency Rule):

- **วงใน** ไม่รู้จักวงนอก (ไม่มี import จาก Framework/UI/DB เข้าไปใน Domain)
- **วงนอก**  implement **interface** ที่วงในกำหนด แล้ว inject เข้าไป (Dependency Inversion)

### วงชั้นหลัก (จากใน → นอก)

| ชั้น | ชื่อ | ความรับผิดชอบ | ตัวอย่าง |
|------|------|----------------|----------|
| 1 | **Entities** | กฎธุรกิจระดับองค์กร (domain models) | InvoiceRequest, PosStore, User |
| 2 | **Use Cases** | กฎธุรกิจระดับแอป (application logic) | CreateInvoiceRequestUseCase, ApproveUserUseCase |
| 3 | **Interface Adapters** | แปลงข้อมูลระหว่าง use case กับโลกภายนอก | Controllers, Presenters, Repositories (impl) |
| 4 | **Frameworks & Drivers** | เฟรมเวิร์กและไดรเวอร์ | Express, React, MSSQL driver, HTTP client |

### ประโยชน์ที่ได้

- **Testability**: Use cases และ entities ทดสอบด้วย unit test โดยไม่ต้องมี DB/HTTP
- **Independence**: เปลี่ยน UI (React → อื่น) หรือ DB (MSSQL → PostgreSQL) โดยไม่แตะ domain
- **Clarity**: โฟกัสที่ business rules อยู่ตรงกลาง โค้ดอ่านตาม flow ได้ชัด

---

## 2. วิเคราะห์โครงสร้างปัจจุบัน

### 2.1 Frontend (React + TypeScript)

```
frontend/src/
├── adapters/           # การเชื่อมต่อกับ Backend (API, Auth)
│   ├── api-adapter.ts  # IDataAdapter → HTTP ไป Express
│   ├── auth-adapter.ts # IAuthAdapter → HTTP
│   └── types.ts        # Interfaces IDataAdapter, IAuthAdapter
├── components/         # UI components (รวม shared + feature)
├── contexts/           # AuthContext, LanguageContext
├── data/               # ข้อมูลคงที่ (ที่อยู่ไทย ฯลฯ)
├── features/          # Logical grouping (ยังเป็น index.ts บางส่วน)
├── hooks/
├── lib/                # api-config, export-utils, invoice-helpers, qr-utils, validation
├── pages/              # หน้าแต่ละ route
├── services/           # Domain services (เรียก adapter)
│   ├── admin.service.ts
│   ├── auth.service.ts
│   ├── buyer.service.ts
│   ├── invoice.service.ts
│   ├── pos-store.service.ts
│   └── ...
└── types/              # invoice.ts (domain-like types)
```

**การไหลของข้อมูลปัจจุบัน:**

```
Page → Service → Adapter (IDataAdapter/IAuthAdapter) → HTTP → Backend
         ↑
    บาง logic อยู่ใน Service (เช่น createInvoiceRequest: validate POS, create buyer, create request)
```

**สิ่งที่ตรงกับ Clean Architecture แล้ว:**

- มี **Adapter** (api-adapter, auth-adapter) เป็นชั้นเชื่อมกับโลกภายนอก
- มี **Interfaces** (IDataAdapter, IAuthAdapter) ใน adapters/types.ts
- **types/invoice.ts** ใกล้กับ Entities (แต่ยังถูกใช้ทั้งใน adapter และใน UI)

**สิ่งที่ยังไม่ตรง:**

- **Services** อยู่ระหว่าง Page กับ Adapter แต่ไม่ใช่ “Use Case” แบบ Clean Architecture  
  - บาง service เป็นแค่พาส-ทรูไป adapter  
  - บาง service มี business logic (เช่น `invoice.service.ts`: validate POS, สร้าง buyer, สร้าง request) แต่ไม่ได้แยกเป็น “use case” ชัดเจน และยังผูกกับ adapter โดยตรง (import จาก api-config)
- **ไม่มี Entity layer แยกชัด** — types ใช้ร่วมกันทั้ง domain และ UI
- **Pages/Components** รู้จักทั้ง service และบางครั้ง adapter โดยตรง ไม่ได้ inject จาก “วงนอก”
- **features/** ยังเป็น logical mapping อย่างเดียว ยังไม่ใช่โฟลเดอร์ตาม use case

### 2.2 Backend (Node.js + Express + MSSQL)

```
backend/src/
├── app.js              # Express setup, route mounting
├── config/
│   └── database.js     # MSSQL pool, query()
├── middleware/         # auth, validation
├── routes/             # หนึ่งไฟล์ต่อ resource (admin, auth, invoice-requests, ...)
├── services/           # notify.service เท่านั้น
├── utils/              # problem (RFC7807), mail, upload
├── jobs/               # daily-notify.job
└── migrations/         # SQL
```

**การไหลของข้อมูลปัจจุบัน:**

```
HTTP Request → Route → [Middleware] → ใน route handler: query(db) + logic + res.json()
```

**สิ่งที่ตรงกับ Clean Architecture แล้ว:**

- มี **middleware** (auth, validation) แยกออกมา
- มี **utils** (problem, mail, upload) เป็น helper ระดับ infrastructure
- มี **config/database.js** แยกการเชื่อมต่อ DB

**สิ่งที่ยังไม่ตรง:**

- **ไม่มี Entity layer** — ไม่มี domain model เป็นของตัวเอง (ใช้แค่ row จาก DB + map เป็น camelCase)
- **ไม่มี Use Case layer** — logic อยู่ใน route handler โดยตรง (เช็ค admin, hash password, insert profile, insert role ฯลฯ)
- **ไม่มี Repository** — route เรียก `query()` จาก config/database โดยตรง
- **Business logic กระจาย** ในหลาย route file ทำให้ทดสอบยาก ต้อง mock DB และ HTTP

---

## 3. จุดที่ควรปรับ (Pain Points)

| ปัญหา | Frontend | Backend | ผลกระทบ |
|-------|----------|---------|--------|
| Business logic กระจาย | ใน service และบางครั้งใน component | ใน route handler | ทดสอบยาก, เปลี่ยนกฎธุรกิจต้องไล่หลายที่ |
| ไม่มี Domain layer ชัด | types ใช้ร่วม UI + adapter | ใช้แค่ผลจาก DB | ไม่มี single source of truth สำหรับกฎธุรกิจ |
| ผูกกับ Infrastructure | service import adapter จาก api-config | route import query จาก config | เปลี่ยน backend/DB กระทบหลายไฟล์ |
| Use case ไม่ชัด | service ทำทั้ง orchestrate + เรียก adapter | route ทำทั้ง validate + DB + response | อ่าน flow ธุรกิจไม่ชัด |
| ทดสอบต้อง mock ทั้งก้อน | mock adapter / fetch | mock DB pool | Unit test หนัก, ช้า |

---

## 4. โครงสร้างที่เสนอ (Clean Architecture)

### 4.1 Frontend (เสนอโครงสร้าง)

```
frontend/src/
├── domain/                    # ชั้น 1: Entities
│   ├── entities/
│   │   ├── invoice.ts         # InvoiceRequest, ShortInvoice, Buyer, PosStore (ย้าย/ refactor จาก types)
│   │   ├── user.ts            # User, Role
│   │   └── index.ts
│   └── value-objects/         # (ถ้าต้องการ) TaxId, Email, etc.
│
├── application/               # ชั้น 2: Use Cases
│   ├── use-cases/
│   │   ├── invoice/
│   │   │   ├── create-invoice-request.use-case.ts
│   │   │   ├── get-invoice-requests.use-case.ts
│   │   │   └── ports.ts       # IInvoiceRepository, IPosStoreRepository (interfaces)
│   │   ├── auth/
│   │   │   ├── sign-in.use-case.ts
│   │   │   ├── sign-up.use-case.ts
│   │   │   └── ports.ts       # IAuthRepository
│   │   ├── admin/
│   │   │   ├── approve-user.use-case.ts
│   │   │   └── ports.ts
│   │   └── ...
│   └── ports/                 # Interfaces ที่ use case ต้องการ (รวมจาก use-cases/*/ports)
│       ├── invoice.ports.ts
│       ├── auth.ports.ts
│       └── ...
│
├── adapters/                 # ชั้น 3: Interface Adapters (implement ports)
│   ├── api/
│   │   ├── invoice.api.adapter.ts   # implements IInvoiceRepository
│   │   ├── auth.api.adapter.ts     # implements IAuthRepository
│   │   └── ...
│   ├── presenters/            # (ถ้าต้องการ) แปลง use case result → view model
│   └── ...
│
├── infrastructure/           # ชั้น 4: Frameworks & Drivers
│   ├── http/                  # fetch wrapper, base URL, auth header (แทน api-adapter ระดับ HTTP)
│   ├── config/                # api-config, env (VITE_*)
│   └── ...
│
├── presentation/              # ชั้น 4: UI (React)
│   ├── pages/
│   ├── components/
│   ├── contexts/
│   └── hooks/
│
├── shared/                   # อะไรที่ใช้ข้ามชั้น (ถ้าจำเป็น)
│   ├── lib/                   # validation, format (ที่ไม่ผูก domain)
│   └── data/                  # thailand-address ฯลฯ
│
└── main.tsx, App.tsx         # Composition root: สร้าง adapter, inject เข้า use case
```

**กฎการอ้างอิง (Frontend):**

- `domain` ไม่ import จาก application, adapters, infrastructure, presentation
- `application` import เฉพาะ `domain` + `ports` (interface) ไม่ import adapter จริง
- `adapters` implement `application/ports` และใช้ `infrastructure/http`
- `presentation` เรียก use case (ที่ inject adapter แล้ว) ไม่เรียก adapter โดยตรง

### 4.2 Backend (เสนอโครงสร้าง)

```
backend/src/
├── domain/                   # ชั้น 1: Entities
│   ├── entities/
│   │   ├── invoice-request.js
│   │   ├── profile.js
│   │   ├── pos-store.js
│   │   └── ...
│   └── value-objects/        # (ถ้าต้องการ)
│
├── application/              # ชั้น 2: Use Cases
│   ├── use-cases/
│   │   ├── invoice/
│   │   │   ├── create-invoice-request.use-case.js
│   │   │   ├── get-invoice-requests.use-case.js
│   │   │   └── ports.js       # IInvoiceRepository, IUnitOfWork (interface)
│   │   ├── admin/
│   │   │   ├── setup-admin.use-case.js
│   │   │   ├── approve-user.use-case.js
│   │   │   └── ports.js
│   │   ├── auth/
│   │   │   └── ...
│   │   └── ...
│   └── ports/
│       ├── repositories.js   # IInvoiceRequestRepository, IProfileRepository, ...
│       └── services.js       # IEmailService, INotifyService (สำหรับ use case เรียก)
│
├── adapters/                 # ชั้น 3: Interface Adapters
│   ├── web/                  # HTTP layer
│   │   ├── controllers/
│   │   │   ├── invoice-requests.controller.js
│   │   │   ├── admin.controller.js
│   │   │   └── ...
│   │   ├── middleware/       # ย้ายจาก src/middleware
│   │   ├── routes/           # เบาบาง: แค่ mount controller
│   │   └── presenters/       # แปลง use case result → RFC7807 / JSON
│   ├── persistence/          # Repository implementations
│   │   ├── mssql/
│   │   │   ├── invoice-request.repository.js
│   │   │   ├── profile.repository.js
│   │   │   └── ...
│   │   └── ...
│   └── external/             # Mail, LINE Notify, DBD/RD API (implement IEmailService ฯลฯ)
│       ├── mail.adapter.js
│       └── notify.adapter.js
│
├── infrastructure/           # ชั้น 4: Frameworks & Drivers
│   ├── database/             # connection pool, query helper (ย้ายจาก config)
│   ├── express/              # app.js, 404, error handler
│   └── config/               # env, config object
│
└── composition-root.js       # สร้าง repository, use case, controller แล้ว inject
```

**กฎการอ้างอิง (Backend):**

- `domain` ไม่ขึ้นกับ Express, MSSQL, หรือไฟล์ใน infrastructure
- `application` ขึ้นกับแค่ `domain` + `ports` (repository/service interfaces)
- `adapters/web` (controllers) เรียก use case; `adapters/persistence` implement repository
- `infrastructure` เป็นคนสร้าง connection, โหลด env

### 4.3 ตัวอย่าง Use Case (Backend)

**ก่อน (logic ใน route):**

```javascript
// admin.routes.js - ทุกอย่างอยู่ใน route
router.post('/setup', validators.adminSetup, async (req, res) => {
  const { email, password, fullName } = req.body;
  const adminCheck = await query(`SELECT COUNT(*) ...`);
  if (adminCheck.recordset[0].count > 0) return sendProblem(...);
  const emailCheck = await query('SELECT id FROM profiles WHERE email = @email', { email });
  if (emailCheck.recordset.length > 0) return sendProblem(...);
  const hashedPassword = await bcrypt.hash(password, 10);
  await query('INSERT INTO profiles ...');
  await query('INSERT INTO user_roles ...');
  res.json({ userId: ... });
});
```

**หลัง (Use Case + Controller):**

```javascript
// application/use-cases/admin/setup-admin.use-case.js
async function setupAdmin(deps, { email, password, fullName }) {
  const { adminRepository, profileRepository, passwordHasher } = deps;
  if (await adminRepository.hasAdmin()) throw new AdminAlreadyExistsError();
  if (await profileRepository.findByEmail(email)) throw new EmailAlreadyExistsError();
  const hashedPassword = await passwordHasher.hash(password);
  const profile = await profileRepository.create({ email, fullName, hashedPassword });
  await adminRepository.addAdminRole(profile.id);
  return { userId: profile.id };
}

// adapters/web/controllers/admin.controller.js
router.post('/setup', validators.adminSetup, async (req, res) => {
  try {
    const result = await setupAdmin(req.di, req.body);
    res.json(result);
  } catch (e) {
    if (e instanceof AdminAlreadyExistsError) return sendProblem(res, { status: 403, ... });
    if (e instanceof EmailAlreadyExistsError) return sendProblem(res, { status: 409, ... });
    throw e;
  }
});
```

Repository และ passwordHasher ถูก inject ผ่าน `req.di` (หรือ constructor) ที่ composition root สร้างไว้

---

## 5. แนวทาง Refactor แบบ Incremental

ไม่จำเป็นต้องย้ายทั้งโปรเจกต์ในคราวเดียว แนะนำทำเป็นขั้นเล็ก ๆ แล้วค่อยขยาย

### Phase 1: เตรียมความพร้อม (ไม่กระทบ flow เดิม)

- **Frontend**
  - สร้างโฟลเดอร์ `domain/entities` แล้วคัดลอก/ย้าย types จาก `types/invoice.ts` เป็น domain entities (อาจยังให้ types/invoice re-export จาก domain อยู่ก่อน)
  - สร้าง `application/ports` กำหนด interface ที่ use case จะใช้ (เช่น `IInvoiceRepository`) โดยยังไม่บังคับให้ adapter ใหม่ implement ทันที
- **Backend**
  - สร้างโฟลเดอร์ `domain/entities` กับ `application/use-cases` และ `application/ports`
  - เลือก **หนึ่ง flow** (เช่น Admin Setup) แยก logic ออกเป็น use case + repository interface ในไฟล์ใหม่ โดย route เดิมยังเรียก `query()` อยู่ (เก็บ route เดิมไว้)

### Phase 2: แยก Use Case ชัดหนึ่ง flow

- **Backend**
  - ทำ **Admin Setup** ให้ครบ: สร้าง `SetupAdminUseCase`, สร้าง `IProfileRepository` / `IAdminRepository` (หรือเทียบเท่า), สร้าง adapter ที่ implement ด้วย `query()` ในไฟล์เดิม แล้วให้ route เรียก use case แทนการเขียน logic ใน route
  - เพิ่ม unit test สำหรับ `SetupAdminUseCase` โดย mock repository
- **Frontend**
  - เลือก **หนึ่ง flow** (เช่น สร้าง invoice request): สร้าง `CreateInvoiceRequestUseCase` ที่รับ port (repository) แล้วย้าย logic จาก `invoice.service.ts` เข้า use case; สร้าง adapter ที่ implement port โดยภายในเรียก `dataAdapter` เหมือนเดิม

### Phase 3: ขยายไป flow อื่นและ Repository จริง

- **Backend**
  - ทำ flow อื่น (Auth, Invoice CRUD, Tourist VAT Refund) เป็น use case + repository
  - ย้ายการเรียก `query()` จาก route ออกไปอยู่ใน **Repository** (เช่น `MssqlInvoiceRequestRepository`) ให้ route/controller เหลือแค่เรียก use case
- **Frontend**
  - ทำ flow อื่นให้เรียก use case แทน service โดยตรง; ค่อย ๆ ลดบทบาท service เป็น optional wrapper หรือลบออก

### Phase 4: จัดโฟลเดอร์และ Dependency ให้ตรง Clean Architecture

- ย้ายไฟล์ให้ตรงโครงสร้างในหัวข้อ 4
- ตรวจสอบว่า domain ไม่มี import จาก application/adapters/infrastructure
- ตั้ง lint rule (เช่น eslint no-restricted-imports) กันวงในไม่ให้ import วงนอก

---

## 6. ความเสี่ยงต่อ Phase และการลดความเสี่ยง

แต่ละ Phase มีจุดที่ **เสี่ยงให้ระบบพัง** (regression) ได้ดังนี้ และควรลดความเสี่ยงตามแนวทางด้านล่าง

### Phase 1: เตรียมความพร้อม

| ความเสี่ยง | สาเหตุ | ผลที่อาจเกิด | วิธีลดความเสี่ยง |
|------------|--------|----------------|-------------------|
| **Import path พัง** | ย้าย types จาก `types/invoice.ts` ไป `domain/entities` แล้วมีที่อื่นยัง import จาก path เดิม | Build error, หน้าไม่โหลด | เก็บ `types/invoice.ts` ไว้แล้ว **re-export** จาก domain (เช่น `export * from '@/domain/entities'`) ไม่ลบ path เดิมใน Phase 1 |
| **Circular dependency** | domain ไปอ้าง types ใน lib หรือ adapters โดยไม่ตั้งใจ | Runtime error / build วน loop | ตรวจว่า domain มีแค่ types ล้วน ไม่ import จาก `lib/`, `adapters/`, `services/` |
| **Backend: route ยังไม่เปลี่ยน แต่เพิ่มไฟล์ use case** | เขียน use case ใหม่แล้ว route ยังเรียก `query()` ตรง ๆ — ถ้าไปแก้ route พร้อมกันอาจพลาด | Logic ซ้ำสองที่ หรือ route เรียก use case แต่ inject ผิด | ใน Phase 1 **ไม่ต้องให้ route เรียก use case** — แค่สร้างโฟลเดอร์ + ไฟล์ use case (หรือ copy logic ไปไว้ในไฟล์ use case โดย route ยังทำงานแบบเดิม) |

**สรุป Phase 1:** ทำแบบ **เพิ่มของใหม่โดยไม่ลบ/ไม่เปลี่ยนจุดเรียกเดิม** — ย้าย types ผ่าน re-export, สร้างโฟลเดอร์และ ports โดยยังไม่มีใครใช้

---

### Phase 2: แยก Use Case ชัดหนึ่ง flow

| ความเสี่ยง | สาเหตุ | ผลที่อาจเกิด | วิธีลดความเสี่ยง |
|------------|--------|----------------|-------------------|
| **Backend: route เปลี่ยนไปเรียก use case แต่ inject ผิด** | สร้าง repository ที่รับ `query` แต่ส่ง parameter/รูปแบบไม่ตรงกับที่ use case คาด | Admin Setup ล้ม (เช่น insert ไม่ครบ, role ไม่ติด) | เขียน **integration test** (หรือ manual test) สำหรับ Admin Setup ก่อน refactor แล้วรันซ้ำหลังเปลี่ยน route ให้เรียก use case |
| **Backend: Error ไม่ map กลับเป็น RFC7807** | Use case throw custom error แต่ controller ไม่จับ → กลายเป็น 500 หรือ message ผิด | Client ได้ status/ข้อความผิด, ทดสอบ E2E fail | ใน controller **จับ error ทุกประเภท** ที่ use case โยน แล้ว map เป็น `sendProblem(res, ...)` ตามชนิด error (และมี default สำหรับ unknown) |
| **Backend: Transaction / ลำดับการทำงานผิด** | แยกเป็น use case + repository แล้วมีการ insert หลายตาราง — ถ้าไม่มี transaction และ step กลาง fail | ข้อมูลครึ่งเดียว (เช่น มี profile แต่ไม่มี user_roles) | ใช้ transaction ใน repository หรือส่ง connection เข้า use case; ก่อน refactor ตรวจว่า route เดิมมี transaction อยู่หรือไม่ |
| **Frontend: Page ยังเรียก service แต่ service เปลี่ยนไปเรียก use case** | Service กลายเป็นแค่ wrapper เรียก use case; ถ้า inject adapter ผิดหรือ use case รับ parameter ผิด | หน้าสร้าง invoice request ไม่ทำงาน / error ไม่แสดง | เก็บ **การเรียก service ไว้เหมือนเดิม** — แค่ย้าย logic จาก service เข้า use case แล้วให้ service เรียก use case (และ inject adapter เดิม); ทดสอบ flow สร้าง invoice หลัง refactor |
| **Frontend: Adapter กับ Port ไม่ตรง** | สร้าง port (interface) แล้วให้ api-adapter implement — ถ้า method หรือ return type ไม่ตรง | TypeScript อาจผ่านแต่ runtime พฤติกรรมผิด (เช่น field หาย) | ใช้ **interface ตัวเดียว** ระหว่าง use case กับ adapter; รัน type-check และทดสอบ flow จริง |

**สรุป Phase 2:** ก่อนเปลี่ยน route/flow ให้ **มีชุดทดสอบ (manual หรือ automated) ของ flow นั้น** แล้วหลัง refactor รันซ้ำ; Backend ต้องจับ error และ transaction ให้ตรงกับของเดิม; Frontend เก็บ entry point (Page → Service) ไว้ก่อน แค่ย้าย logic ไปที่ use case

---

### Phase 3: ขยายไป flow อื่นและ Repository จริง

| ความเสี่ยง | สาเหตุ | ผลที่อาจเกิด | วิธีลดความเสี่ยง |
|------------|--------|----------------|-------------------|
| **Backend: ย้าย query จาก route ไป repository แล้ว SQL/พารามิเตอร์ผิด** | Copy-paste SQL ไป repository แล้วแก้ path หรือชื่อ parameter ผิด | ข้อมูลผิด, null, หรือ error 500 | ทำทีละ route; หลังย้ายแต่ละก้อนให้รัน test / manual test ของ endpoint นั้น; เปรียบเทียบ response กับของเดิม (snapshot หรือ assertion) |
| **Backend: Route หลายตัวใช้ logic ร่วมกัน** | บาง route อาจเรียก helper หรือ query ร่วม — แยกไปคนละ repository แล้ว logic กระจายหรือไม่ตรงกัน | พฤติกรรมไม่สม่ำเสมอ (เช่น validation ไม่เท่ากัน) | ระบุจุดที่ใช้ร่วมกันก่อน refactor; ย้ายไปที่ use case หรือ shared helper ใน application/domain แล้วให้ repository เรียกผ่าน port/interface |
| **Frontend: ลดบทบาท service / ลบ service** | เปลี่ยนจาก Page → Service → Use case เป็น Page → Use case โดยตรง แล้วลืม inject หรือ composition root ยังไม่ย้าย | หน้าพัง (undefined, ไม่มีข้อมูล) | ไม่ลบ service ในคราวเดียว — ให้ Page เรียก use case ผ่าน hook หรือ wrapper ก่อน; ตรวจว่า composition root (หรือ context) ส่ง use case + adapter ถูกต้อง |
| **ทั้งคู่: Flow ที่พึ่งพากัน** | เช่น Auth กับ Admin — ถ้า refactor Auth ก่อน แล้ว Admin ยังใช้ session/token แบบเดิม อาจกระทบเมื่อเปลี่ยนรูปแบบ session | Login/Admin flow พัง | Refactor flow ที่ **ไม่พึ่ง flow อื่นมาก** ก่อน (เช่น Admin Setup, Create Invoice); flow อย่าง Auth ค่อยทำทีหลังและทดสอบการ integrate |

**สรุป Phase 3:** ทำ **ทีละ flow / ทีละ route**; หลังย้ายแต่ละจุดให้ทดสอบ endpoint หรือหน้าที่เกี่ยวข้อง; ระวัง logic ร่วมและ flow ที่พึ่งพากัน

---

### Phase 4: จัดโฟลเดอร์และ Dependency

| ความเสี่ยง | สาเหตุ | ผลที่อาจเกิด | วิธีลดความเสี่ยง |
|------------|--------|----------------|-------------------|
| **ย้ายไฟล์แล้ว import ขาด/ผิด path** | ย้าย domain, application, adapters ไปตามโครงสร้างใหม่ แล้วมีไฟล์ยังใช้ path เก่า | Build fail หรือ runtime ไม่เจอ module | ใช้ IDE refactor (Move File / Update Imports); รัน build และ test หลังย้ายทุกครั้ง; ค่อยย้ายทีละโฟลเดอร์ |
| **Lint rule เข้มเกิน** | ตั้ง no-restricted-imports กันวงในไม่ให้ import วงนอก แล้วมีจุดที่ยังต้องอ้างข้ามชั้นชั่วคราว | Build fail เยอะ, ต้อง disable lint | เริ่มจาก **warning** ก่อน ไม่ใช่ error; แก้จุดที่ผิดกฎทีละจุด แล้วค่อยเปลี่ยนเป็น error |
| **Composition root / DI กระจาย** | ย้ายไฟล์แล้วจุดที่สร้าง use case + inject adapter อยู่หลายที่ (เช่น ในหลาย route หรือหลาย component) | สับสนว่า dependency ถูกสร้างที่ไหน, inject ผิด | ให้ **จุดสร้าง dependency มีที่เดียว** (backend: composition-root หรือ app.js; frontend: context หรือ root component) แล้วส่งลงไปทาง props/context |

**สรุป Phase 4:** ย้ายทีละส่วน + อัปเดต import; ใช้ lint แบบค่อย ๆ เข้ม; รวมจุดสร้าง dependency ให้อยู่ที่เดียว

---

### Checklist ก่อน-หลัง แต่ละ Phase (ลดโอกาสพัง)

- **ก่อนเริ่ม Phase**
  - มีชุดทดสอบ (manual หรือ automated) สำหรับ flow ที่จะ refactor
  - Commit / branch แยกไว้ เพื่อ rollback ได้
- **หลังจบ Phase**
  - รัน `npm run build` (frontend + backend) ผ่าน
  - รัน test (ถ้ามี) ผ่าน
  - ทดสอบ flow ที่แก้ (เช่น Admin Setup, สร้าง invoice request) กับของเดิมว่าได้ผลเหมือนกัน
- **กรณีพัง**
  - ไม่แก้ต่อยาว — **revert** แล้วทำใหม่ทีละขั้นเล็กกว่า (เช่น แก้แค่หนึ่ง route หรือหนึ่ง use case)

---

## 7. สรุปและลำดับความสำคัญ

| ลำดับ | การดำเนินการ | ผลที่ได้ |
|-------|----------------|----------|
| 1 | วิเคราะห์และบันทึก flow หลัก (Admin Setup, Create Invoice, Auth, e-VRT) | มีแผน refactor ชัดต่อ flow |
| 2 | สร้าง domain/entities (FE + BE) และ application/ports | พื้นที่สำหรับ use case และ inversion of control |
| 3 | Refactor Admin Setup (BE) เป็น use case + repository interface + adapter | ต้นแบบ Clean Architecture ใน backend |
| 4 | Refactor Create Invoice Request (FE) เป็น use case + port + adapter | ต้นแบบ Clean Architecture ใน frontend |
| 5 | ขยายไป flow อื่นและเพิ่ม unit test ให้ use case | ลด regression, เปลี่ยน DB/API ง่ายขึ้น |
| 6 | จัดโฟลเดอร์และกฎ import ให้ตรง Clean Architecture | โครงสร้างยั่งยืน อ่านและต่อยอดง่าย |

**ข้อควรระวัง:**

- ไม่ย้ายทุก route/ทุก service พร้อมกัน — เลือก flow ที่สำคัญและมี logic ชัดก่อน
- เก็บ backward compatibility ระหว่าง refactor (route เดิมยังทำงานได้)
- เพิ่ม test ก่อนหรือควบคู่กับการย้าย logic เข้า use case จะช่วยลดความเสี่ยง
- **ควบคุมและทดสอบทีละขั้น:** ใช้ `docs/REFACTOR-CONTROL-AND-TEST-PROTOCOL.md` สำหรับ baseline ก่อน refactor และ verification หลัง refactor

---

**เอกสารที่เกี่ยวข้อง**

- `docs/REFACTOR-CONTROL-AND-TEST-PROTOCOL.md` — **โปรโตคอลควบคุมและทดสอบทีละขั้น** ก่อนและหลัง Refactor (baseline, verification, checklist ต่อ Phase)
- `PROJECT-STRUCTURE.md` — โครงสร้างปัจจุบัน
- `docs/NAMING-STANDARD.md` — naming convention
- `docs/TESTING-GUIDE.md` — คู่มือการทดสอบระบบ
- Uncle Bob, *Clean Architecture*, Ch. 19–23 (Layers, Use Cases, Interface Adapters)
