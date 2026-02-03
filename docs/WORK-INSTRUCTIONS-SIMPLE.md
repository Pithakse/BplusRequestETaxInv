# คำสั่งงานแบบย่อ: จัดระเบียบโค้ดและเตรียม Binary Package

## 🎯 เป้าหมาย

1. จัดระเบียบโค้ด (แยก Component/Service, ลบโค้ดไม่จำเป็น)
2. แยก Frontend/Backend ชัดเจน
3. สร้าง Binary Packages สำหรับส่งมอบ
4. สร้าง Scripts สำหรับ Build และ ZIP

---

## 📋 ขั้นตอน

### 1. จัดระเบียบโค้ด

**1.1 แยก Component/Service**
- Components: `components/ui/`, `components/steps/`, `components/`
- Services: แยกตาม domain (`admin.service.ts`, `auth.service.ts`, etc.)

**1.2 ลบโค้ดไม่จำเป็น**
- ลบ `console.log` (เก็บเฉพาะ `console.error()`)
- ลบ Mock Data
- แก้ TODO comments

**1.3 ตรวจสอบ Naming**
- Frontend/API: `camelCase`
- Database: `snake_case`

### 2. แยก Frontend/Backend

**2.1 สร้างโครงสร้าง**
```
ProjectRoot/
├── frontend/     # Frontend
├── backend/      # Backend
├── scripts/      # Build scripts
└── docs/         # Documentation
```

**2.2 ย้ายไฟล์ Frontend**
- ย้าย `src/`, `public/`, `package.json`, config files → `frontend/`
- อัปเดต paths ใน config files

**2.3 ตรวจสอบ Backend**
- Backend อยู่ที่ `backend/`

### 3. สร้าง Build Scripts

**3.1 `build-frontend-binary.ps1`**
- Install dependencies
- Build frontend
- Copy `dist/` และ config files

**3.2 `build-backend-binary.ps1`**
- Install production dependencies
- Copy `src/`, `node_modules/`, config files

**3.3 `build-all-binaries.ps1`**
- เรียก build ทั้งสอง

**3.4 `create-zip-files.ps1`**
- สร้าง ZIP จาก binary packages
- Option: `-SkipNodeModules` (แนะนำ)

### 4. แก้ปัญหา Build

**4.1 Syntax Errors**
- ค้นหาและแก้ไข `console.log` ที่ไม่สมบูรณ์

**4.2 Path Issues**
- ใช้ absolute paths ใน scripts

**4.3 npm Issues**
- ตรวจสอบ `package-lock.json` ก่อนใช้ `npm ci`

### 5. สร้างเอกสาร

- คู่มือการเตรียม Binary
- Quick start guide
- Troubleshooting guide
- อัปเดต README

---

## 🚀 การใช้งาน

```powershell
# Build binaries
cd scripts
.\build-all-binaries.ps1

# Create ZIP files (แนะนำ: ใช้ -SkipNodeModules)
.\create-zip-files.ps1 -Version "1.0.0" -SkipNodeModules
```

---

## ✅ Checklist

- [ ] Components/Services แยกชัดเจน
- [ ] ลบโค้ดไม่จำเป็นแล้ว
- [ ] Frontend/Backend แยกชัดเจน
- [ ] Build scripts ทำงานได้
- [ ] ZIP files สร้างสำเร็จ
- [ ] เอกสารครบถ้วน

---

**ดูรายละเอียด:** `docs/WORK-INSTRUCTIONS-SUMMARY.md`
