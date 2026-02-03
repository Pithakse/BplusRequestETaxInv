# คู่มือด่วน: การเตรียม Binary สำหรับส่งมอบ

## 🚀 Quick Start (2 ขั้นตอน)

### วิธีที่ 1: ใช้ Script อัตโนมัติ (แนะนำ - สร้าง ZIP อัตโนมัติ)

```powershell
cd scripts
.\create-delivery-package.ps1 -Version "1.0.0"
```

Script จะสร้าง delivery package ที่สมบูรณ์พร้อม:
- Binary packages (ZIP files)
- เอกสารทั้งหมด
- Checklist สำหรับตรวจสอบ

Output จะอยู่ที่: `delivery-package-YYYYMMDD/`

### วิธีที่ 1.1: สร้าง ZIP จาก Binary ที่ Build แล้ว

ถ้าคุณ build binary แล้วด้วย `build-all-binaries.ps1` และต้องการสร้าง ZIP:

```powershell
cd scripts
.\create-zip-files.ps1 -Version "1.0.0"
```

**ถ้า Backend ZIP hang หรือใช้เวลานาน:**
```powershell
# ใช้ -SkipNodeModules เพื่อข้าม node_modules (แนะนำ)
.\create-zip-files.ps1 -Version "1.0.0" -SkipNodeModules
```

**หมายเหตุ:** 
- `-SkipNodeModules` จะทำให้ ZIP เร็วมาก (ไม่กี่วินาที)
- ผู้รับมอบต้องรัน `npm install --production` หลัง extract
- ดูรายละเอียดเพิ่มเติมใน `docs/BINARY-ZIP-TROUBLESHOOTING.md`

Output จะอยู่ที่: `delivery-zips/`

### วิธีที่ 2: ทำเองทีละขั้นตอน

#### 1. Build ทั้ง Frontend และ Backend

```powershell
cd scripts
.\build-all-binaries.ps1
```

#### 2. สร้าง ZIP Files

```powershell
cd ..\delivery

# Frontend
Compress-Archive -Path frontend-binary\* -DestinationPath frontend-binary-v1.0.0-$(Get-Date -Format 'yyyyMMdd').zip -Force

# Backend
Compress-Archive -Path backend-binary\* -DestinationPath backend-binary-v1.0.0-$(Get-Date -Format 'yyyyMMdd').zip -Force
```

#### 3. ตรวจสอบและส่งมอบ

```powershell
# ตรวจสอบไฟล์
Get-ChildItem *.zip | Select-Object Name, @{Name="Size(MB)";Expression={[math]::Round($_.Length/1MB, 2)}}

# ส่งมอบไฟล์:
# - frontend-binary-v*.zip
# - backend-binary-v*.zip
# - docs/BINARY-DELIVERY-GUIDE.md (หรือ INSTALLATION-GUIDE.md)
```

---

## 📋 Checklist สั้นๆ

### Frontend Binary
- [ ] Build สำเร็จ (`dist/` มีไฟล์)
- [ ] ไม่มี `src/` หรือ `node_modules/`
- [ ] มี README.md และ DEPLOYMENT.md
- [ ] ทดสอบเปิดใน browser ได้

### Backend Binary (ชุดส่ง Tester – ไม่ส่ง source)
- [ ] ไม่มี `src/` — เฉพาะ `dist/app.js`, `migrations/`, `scripts/`
- [ ] ไม่มี `node_modules/` — ผู้รับรัน `npm ci` หลังแตกไฟล์
- [ ] ไม่มี `.env` จริง (มีเฉพาะ `.env.example`)
- [ ] มี README.md และ DEPLOYMENT.md
- [ ] ทดสอบรัน migrations และ start server ได้

### Security
- [ ] ไม่มี credentials hardcode
- [ ] ไม่มี `.env` จริง
- [ ] ไม่มี `.git/` directory

---

## 📦 ส่งมอบอะไรบ้าง? (ชุดส่ง Tester – ไม่ส่ง source)

1. **frontend-binary-v*.zip** - Frontend static files (dist เท่านั้น — ไม่มี src)
2. **backend-binary-v*.zip** - Backend runtime (dist + migrations + scripts — ไม่มี src และ node_modules)
3. **INSTALLATION-GUIDE.md**, **USER-MANUAL.md**, **TESTING-GUIDE.md** - คู่มือการติดตั้งและใช้งาน

---

## 📚 เอกสารเพิ่มเติม

- `docs/BINARY-PREPARATION-GUIDE-TH.md` - คู่มือละเอียดภาษาไทย
- `docs/BINARY-DELIVERY-GUIDE.md` - คู่มือภาษาอังกฤษ
- `frontend-binary/DEPLOYMENT.md` - คู่มือ deploy Frontend
- `backend-binary/DEPLOYMENT.md` - คู่มือ deploy Backend

---

---

## หมายเหตุ: Express + MSSQL

- ระบบใช้ **Express + MSSQL** เท่านั้น (ไม่มี Edge / Supabase)
- ตำแหน่งติดตั้ง Web Service กำหนดได้ที่ Backend (โฟลเดอร์ใดก็ได้)
- Frontend กำหนด URL ของ Web Service ได้ใน **`VITE_API_BASE_URL`** ก่อน build (ดู `docs/FRONTEND-API-URL-CONFIG.md`, `docs/DEPLOYMENT.md`)

---

**Last Updated:** 2026-01-28
