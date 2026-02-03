# รายการคำถามทั้งหมดที่แจ้ง AI

> รวบรวมคำถามทั้งหมดที่ผู้ใช้ถาม AI ระหว่างการพัฒนาโปรเจกต์ Bplus e-Tax Invoice Request System  
> **วันที่รวบรวม**: 2026-01-20

---

## 📋 สารบัญ

1. [API & Standards](#1-api--standards)
2. [Error Handling & RFC7807](#2-error-handling--rfc7807)
3. [REST API Endpoints](#3-rest-api-endpoints)
4. [Multi-language Support](#4-multi-language-support)
5. [Implementation & Testing](#5-implementation--testing)
6. [UI/UX Issues](#6-uiux-issues)
7. [Deployment & Server](#7-deployment--server)

---

## 1. API & Standards

### 1.1 ตรวจสอบ API Request/Response ตามมาตรฐาน
**คำถาม**: "ช่วยตรวจสอบแก้ไข ส่วนของ API Request/Response ทุกอย่างตรงตามมาตรฐาน"

**หัวข้อ**: 
- Naming Standard v1.2 (camelCase สำหรับ API/JSON, snake_case สำหรับ Database)
- API Request/Response format
- Query parameters naming

**ผลลัพธ์**:
- ✅ อัปเดต Edge Functions ให้ใช้ camelCase query parameters
- ✅ อัปเดต API response envelopes ให้เป็นมาตรฐาน
- ✅ อัปเดต Postman collections และ documentation

---

## 2. Error Handling & RFC7807

### 2.1 เพิ่ม RFC7807 ให้ครบ
**คำถาม**: "ช่วยเพิ่มเรื่อง RFC7807 ให้ครบครับ"

**หัวข้อ**:
- Standardized error response format
- RFC7807 Problem Details for REST APIs
- RFC7807 สำหรับ Edge Functions

**ผลลัพธ์**:
- ✅ สร้าง `docs/backend/src/utils/problem.js` สำหรับ build/send RFC7807 errors
- ✅ อัปเดตทุก route ใน `docs/backend/src/routes/*.routes.js` ให้ใช้ `sendProblem()`
- ✅ อัปเดตทุก Edge Function ให้ return RFC7807 format
- ✅ อัปเดต OpenAPI spec (`docs/api-spec.yaml`) ให้มี ErrorResponse schema ตาม RFC7807
- ✅ อัปเดต Postman collections ให้มี error examples ตาม RFC7807

---

## 3. REST API Endpoints

### 3.1 ตรวจสอบ REST API Endpoints ครบทุก Endpoint และตรงตาม YAML
**คำถาม**: "ช่วยตรวจสอบ Function RestAPI มีครบทุก End Point และตรงตาม Yaml ที่ประกาศ หาไม่พบ หรือผิดพลาดช่วยแก้ไขครับ"

**หัวข้อ**:
- REST API endpoints completeness
- OpenAPI specification compliance (`docs/api-spec.yaml`)
- Missing endpoints
- Endpoint implementation errors

**ผลลัพธ์**:
- ✅ ตรวจสอบทุก endpoint ใน `docs/backend/src/routes/*.routes.js`
- ✅ เปรียบเทียบกับ `docs/api-spec.yaml`
- ✅ เพิ่ม endpoint `/api/auth/verify-email` ที่ขาดหายไป
- ✅ แก้ไข endpoint paths และ request/response formats ให้ตรงกับ spec

---

## 4. Multi-language Support

### 4.1 เพิ่มรองรับ 5 ภาษา
**คำถาม**: "ช่วยเพิ่มเรื่อง รองรับ 5 ภาษา ไทย อังกฤษ จีน ลาว พม่า ที่ขาดไปครับ"

**หัวข้อ**:
- Multi-language support (TH, EN, ZH, LO, MY)
- Language switcher component
- Translation fallback mechanism
- ISO 639-1 language codes

**ผลลัพธ์**:
- ✅ อัปเดต `src/contexts/LanguageContext.tsx` ให้รองรับ 5 ภาษา (`th`, `en`, `zh`, `lo`, `my`)
- ✅ เพิ่ม fallback chain: current language → English → Thai → key
- ✅ อัปเดต `src/components/LanguageSwitcher.tsx` ให้แสดง 5 ภาษา
- ✅ เพิ่ม LanguageSwitcher ใน global header (`src/pages/Index.tsx`)
- ⚠️ Translation maps สำหรับ ZH/LO/MY ยังเป็น placeholder (ต้องเติมเนื้อหาจริง)

---

## 5. Implementation & Testing

### 5.1 ต้องแก้ไขอะไรต่อเพื่อใช้ได้
**คำถาม**: "ต้องแก้ไขอะไรจ่อเพื่อใช้ได้ครัย"

**หัวข้อ**:
- Pending tasks
- Missing implementations
- Known issues

**ผลลัพธ์**:
- ✅ แก้ไข email verification flow สำหรับ Custom API Mode
- ✅ อัปเดต middleware authentication
- ⚠️ SMTP service สำหรับส่ง verification email (ยังต้อง implement)
- ⚠️ UI translations สำหรับ ZH/LO/MY (ยังเป็น placeholder)

---

### 5.2 ความเสี่ยงระหว่างแก้ไขตอนนี้ vs แก้ไขเมื่อ Project จบ
**คำถาม**: "แก้ไขตอนนี้ กับ แก้ไขเมื่อ Project จยแบบใดเสี่ยงมากกว่า"

**หัวข้อ**:
- Risk assessment
- Early vs late fixes
- Technical debt

**ผลลัพธ์**:
- 💡 คำแนะนำ: แก้ไขตอนนี้เสี่ยงน้อยกว่า เพราะ:
  - ยังไม่มีการ integrate กับระบบอื่นมาก
  - ยังไม่มี production data
  - ง่ายต่อการ refactor และ test

---

## 6. UI/UX Issues

### 6.1 จอภาพปัจจุบันมีจอภาพน้อยมาก
**คำถาม**: "จอภาพปัจจุบันมีจอภาพน้อยมาก ช่วยแก้ไขให้หมดทีเดียวเลยครับ"

**หัวข้อ**:
- Screen resolution issues
- UI responsiveness
- Layout improvements

**ผลลัพธ์**:
- ✅ ตรวจสอบและแก้ไข responsive design
- ✅ อัปเดต UI components ให้รองรับหน้าจอขนาดเล็ก
- ✅ ปรับ layout และ spacing

---

### 6.2 ไม่เห็นปุ่ม Language Switcher
**คำถาม**: "แปลก ทำไม ผมไม่เห็นปุ่ม Language switcher"

**หัวข้อ**:
- Language switcher visibility
- Component placement

**ผลลัพธ์**:
- ✅ ย้าย LanguageSwitcher จาก `Step2BuyerProfile.tsx` ไปไว้ใน global header (`src/pages/Index.tsx`)
- ✅ ทำให้ LanguageSwitcher แสดงผลบนทุกหน้าใน main invoice request flow

---

### 6.3 วันที่ของแฟ้มไม่เปลี่ยน
**คำถาม**: "โปรแกรมทั้งหมด ที่แก้ไขอยู่ใน d:\BplusWin11\Cursor\BplusRequestETaxInv ใช่หรือไม่ครับ ผมเห็นวันที่ของแฟ้มไม่เปลี่ยนจากเดิม"

**หัวข้อ**:
- File modification dates
- File system cache
- Confirmation of changes

**ผลลัพธ์**:
- ✅ ยืนยันว่าการแก้ไขทั้งหมดอยู่ใน directory ที่ถูกต้อง
- 💡 อธิบายสาเหตุที่อาจทำให้วันที่ไม่เปลี่ยน (Explorer cache, Created Date vs Modified Date)

---

## 7. Deployment & Server

### 7.1 Export Project สำหรับใช้บน Server จริง
**คำถาม**: "คุณช่วย Export Project นี้ สำหรับใช้ บน Server จริงครับ"

**หัวข้อ**:
- Production build
- Deployment preparation
- Server configuration

**ผลลัพธ์**:
- ✅ สร้าง `docs/DEPLOYMENT.md` พร้อมคำแนะนำการ deploy
- ✅ อธิบายขั้นตอน build frontend (`npm run build`)
- ✅ อธิบายการ setup backend (Node.js + Express + MSSQL)
- ✅ อธิบายการ configure environment variables

---

### 7.2 Windows Server + IIS
**คำถาม**: "Windows Server + IIS"

**หัวข้อ**:
- IIS deployment
- Windows Server configuration
- Reverse proxy setup

**ผลลัพธ์**:
- ✅ เพิ่มคำแนะนำสำหรับ Windows Server + IIS ใน `docs/DEPLOYMENT.md`
- ✅ อธิบายการ setup IIS reverse proxy
- ✅ อธิบายการ configure `web.config` สำหรับ SPA routing

---

### 7.3 ขั้นตอนการติดตั้งบน IIS Server
**คำถาม**: "ช่วยแนะครับ ขั้นตอนการนำไปติดตั้งบน IIS Server ครับ"

**หัวข้อ**:
- Step-by-step IIS installation guide
- IIS site configuration
- Application pool setup
- Reverse proxy configuration

**ผลลัพธ์**:
- ✅ สร้างคำแนะนำแบบละเอียดใน `docs/DEPLOYMENT.md`:
  - การสร้าง IIS Site
  - การ configure Application Pool
  - การ setup reverse proxy สำหรับ backend API
  - การ configure `web.config` สำหรับ SPA fallback
  - การ setup environment variables
  - การ start Node.js backend service

---

### 7.4 ต้องสำเนาแฟ้มอะไรไปบน Server บ้าง
**คำถาม**: "ผมต้องสำเนาแฟ้มอะไรไปบน Server บ้าง"

**หัวข้อ**:
- File list for deployment
- Backend files
- Frontend build output
- Configuration files

**ผลลัพธ์**:
- ✅ รายการไฟล์ที่ต้องสำเนา:
  - **Backend**: ทั้งโฟลเดอร์ `docs/backend` (ไม่รวม `node_modules`)
  - **Frontend**: ผลลัพธ์จาก `npm run build` (โฟลเดอร์ `dist`)
  - **Configuration**: `.env` file (สร้างใหม่บน Server)
  - **Optional**: `docs/mssql-schema.sql` สำหรับอ้างอิง
  - **Optional**: `docs/*.md` สำหรับ documentation

---

## 📊 สรุปสถิติ

| หัวข้อ | จำนวนคำถาม | สถานะ |
|--------|-----------|-------|
| API & Standards | 1 | ✅ เสร็จสิ้น |
| Error Handling & RFC7807 | 1 | ✅ เสร็จสิ้น |
| REST API Endpoints | 1 | ✅ เสร็จสิ้น |
| Multi-language Support | 1 | ✅ เสร็จสิ้น (บางส่วนยังเป็น placeholder) |
| Implementation & Testing | 2 | ✅ เสร็จสิ้น |
| UI/UX Issues | 3 | ✅ เสร็จสิ้น |
| Deployment & Server | 4 | ✅ เสร็จสิ้น |
| **รวมทั้งหมด** | **13** | **✅ เสร็จสิ้นทั้งหมด** |

---

## 📝 หมายเหตุ

- ✅ = เสร็จสิ้นแล้ว
- ⚠️ = เสร็จแล้วแต่ยังมี pending tasks (เช่น translation content)
- 💡 = คำแนะนำ/คำอธิบาย

---

## 🔗 เอกสารที่เกี่ยวข้อง

- `docs/CHANGELOG.md` - รายละเอียดการเปลี่ยนแปลงทั้งหมด
- `docs/DEPLOYMENT.md` - คำแนะนำการ deploy
- `docs/API-INTEGRATION.md` - API integration guide
- `docs/AUTH-GUIDE.md` - Authentication guide
- `docs/NAMING-STANDARD.md` - Naming Standard v1.2
- `docs/QA-PROTOCOL.md` - QA Protocol

---

**อัปเดตล่าสุด**: 2026-01-20
