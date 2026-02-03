# Binary Delivery Guide - Tax Invoice System

## 📦 Overview

เอกสารนี้อธิบายวิธีการสร้างและส่งมอบ Binary Packages สำหรับ Frontend และ Backend แยกกัน  
**ชุดส่ง Tester: ไม่ส่ง source code** — Frontend เฉพาะ dist, Backend เฉพาะ bundle (dist) + migrations + scripts

---

## 🎯 Purpose

เพื่อความสะดวกในการส่งมอบและความปลอดภัย (ไม่ส่ง source code):
- **Frontend Binary** - เฉพาะ static files ที่ build แล้ว (dist/) — ไม่มีโฟลเดอร์ src/
- **Backend Binary** - เฉพาะ runtime: dist/app.js (bundle) + migrations/*.sql + scripts/run-migrate.js + node_modules — ไม่มีโฟลเดอร์ src/

---

## 📁 Project Structure

```
BplusRequestETaxInv/
├── frontend/              # Frontend source code
│   ├── src/
│   ├── public/
│   └── package.json
│
├── backend/               # Backend source code
│   ├── src/
│   └── package.json
│
├── scripts/               # Build scripts
│   ├── build-frontend-binary.ps1
│   ├── build-backend-binary.ps1
│   └── build-all-binaries.ps1
│
└── delivery/              # Output directory (created by scripts)
    ├── frontend-binary/
    └── backend-binary/
```

---

## 🚀 Building Binary Packages

### Option 1: Build All (Recommended)

```powershell
cd scripts
.\build-all-binaries.ps1
```

### Option 2: Build Separately

**Frontend:**
```powershell
cd scripts
.\build-frontend-binary.ps1
```

**Backend:**
```powershell
cd scripts
.\build-backend-binary.ps1
```

### Option 3: Custom Output Directory

```powershell
.\build-frontend-binary.ps1 -OutputDir "custom/frontend"
.\build-backend-binary.ps1 -OutputDir "custom/backend"
```

---

## 📦 Frontend Binary Package

### Contents

```
frontend-binary/
├── index.html, assets/   # Built static files ที่ root (ready for deployment)
├── dist/                 # ชุดเดียวกัน
├── web.config            # IIS SPA rewrite (จาก public/)
├── README.md             # Package documentation
└── DEPLOYMENT.md         # Deployment instructions
```

### What's Included

- ✅ **Built static files** - index.html, assets/ ที่ root
- ✅ **web.config** - IIS SPA rewrite (ถ้ามีใน public/)
- ✅ **Documentation** - README, DEPLOYMENT guide

### What's NOT Included (Tester – ตามคำสั่ง)

- ❌ Source code (`src/`) — ไม่ส่ง
- ❌ `node_modules/`, `package.json`, `vite.config.*` — ไม่ส่ง
- ❌ Development dependencies

### Size Estimate

- Typical size: **5-15 MB** (depends on assets)
- Compressed (zip): **2-5 MB**

---

## 📦 Backend Binary Package (No Source – for Tester)

### Contents

```
backend-binary/
├── dist/
│   └── app.js            # Bundled application (no source code)
├── migrations/            # SQL files 001–009
├── scripts/
│   └── run-migrate.js    # Migration runner
├── package.json          # main: dist/app.js, start: node dist/app.js, migrate: node scripts/run-migrate.js
├── package-lock.json     # สำหรับ npm ci
├── .env.example          # Environment template
├── README.md             # Package documentation
└── DEPLOYMENT.md         # Deployment instructions
```

### What's Included

- ✅ **Bundled app** (`dist/app.js`) - ไม่มี source code
- ✅ **Migrations** (`migrations/*.sql`) - 001–009
- ✅ **Migration runner** (`scripts/run-migrate.js`)
- ✅ **Configuration files** - `package.json`, `package-lock.json`, `.env.example`
- ✅ **Documentation** - README, DEPLOYMENT guide

### What's NOT Included (No Source / ตามคำสั่ง)

- ❌ Source code (`src/`) — ไม่ส่ง
- ❌ **node_modules** — ผู้รับรัน `npm ci` หลังแตกไฟล์
- ❌ Development dependencies (nodemon, esbuild, etc.)
- ❌ Daily-notify script (ใช้ได้เมื่อรันจาก source เท่านั้น)
- ❌ Test files, Git history

### Size Estimate

- Typical size: **5-15 MB** (ไม่รวม node_modules)
- Compressed (zip): **2-5 MB**

---

## 📋 Delivery Checklist

### Before Building

- [ ] All code changes committed
- [ ] Tests passing
- [ ] Documentation updated
- [ ] Environment variables documented

### Building

- [ ] Run build scripts successfully
- [ ] Verify output directories created
- [ ] Check file sizes are reasonable

### Package Verification (Tester – No Source)

- [ ] Frontend: เฉพาะ `dist/` (หรือ root ที่มี index.html + assets) — ไม่มี `src/`, ไม่มี `node_modules/`
- [ ] Backend: มี `dist/app.js`, `migrations/*.sql`, `scripts/run-migrate.js` — ไม่มี `src/`
- [ ] Backend ไม่มี `node_modules/` — ผู้รับรัน `npm ci` หลังแตกไฟล์
- [ ] README และ DEPLOYMENT files are present and accurate
- [ ] `.env.example` files are present

### Delivery

- [ ] Create ZIP archives:
  - `frontend-binary-YYYYMMDD.zip`
  - `backend-binary-YYYYMMDD.zip`
- [ ] Include delivery documentation
- [ ] Verify recipient has installation instructions

---

## 📤 Delivery Format

### Recommended Structure

```
delivery/
├── frontend-binary-20260123.zip
├── backend-binary-20260123.zip
├── INSTALLATION-GUIDE.md
└── CHANGELOG.md
```

### ZIP File Naming

- Frontend: `tax-invoice-frontend-v1.0.0-20260123.zip`
- Backend: `tax-invoice-backend-v1.0.0-20260123.zip`

---

## 🔧 Manual Build (Alternative)

If scripts are not available, you can build manually:

### Frontend

```bash
cd frontend
npm install
npm run build
# Copy dist/ to delivery/frontend-binary/dist/
# Copy package.json, .env.example, README.md
```

### Backend (No Source)

```bash
cd backend
npm install
npm run bundle
# Copy dist/, migrations/*.sql (from src/migrations/), scripts/run-migrate.js,
# package.json (main: dist/app.js, start: node dist/app.js, migrate: node scripts/run-migrate.js),
# .env.example, README.md, DEPLOYMENT.md to delivery/backend-binary/
# Then in delivery/backend-binary: npm install --omit=dev
```

---

## 📚 Installation Instructions for Recipients

### Frontend Installation

1. Extract `frontend-binary-*.zip`
2. Copy `dist/` contents to web server
3. Configure web server for SPA routing
4. Set environment variables (if needed, rebuild required)

See `frontend-binary/DEPLOYMENT.md` for detailed steps.

### Backend Installation (Runtime – No Source)

1. Extract `backend-binary-*.zip`
2. Copy to server location
3. Run `npm ci` (ติดตั้ง dependencies — ZIP ไม่รวม node_modules)
4. Configure `.env` from `.env.example`
5. Run migrations: `npm run migrate`
6. Start server: `npm start` (รัน `node dist/app.js`)

See `backend-binary/DEPLOYMENT.md` for detailed steps.

---

## 🔐 Security Considerations

### Before Delivery

- [ ] Remove any hardcoded secrets
- [ ] Verify `.env.example` doesn't contain real credentials
- [ ] Check for API keys in source code
- [ ] Remove test/dummy data

### Environment Variables

- ✅ Include `.env.example` with placeholders
- ❌ Never include actual `.env` with real credentials
- ✅ Document all required variables

---

## 📊 Version Information

Each binary package includes:

- Build date
- Node.js version
- NPM version
- Package version (from package.json)

This information is in the README.md of each package.

---

## 🆘 Troubleshooting

### Build Fails

- Check Node.js version (18+ required)
- Verify all dependencies are available
- Check disk space
- Review error messages

### Package Too Large

- Frontend: Check for large assets, optimize images
- Backend: Verify only production dependencies included

### Missing Files

- Verify source files are in correct locations
- Check build script paths
- Ensure no files are in .gitignore that should be included

---

## 🖥️ IIS + MSSQL Deployment

ระบบใช้ **Express + MSSQL** เท่านั้น (ไม่มี Edge / Supabase)

- **ตำแหน่งติดตั้ง Web Service**: กำหนดได้ที่ Backend (โฟลเดอร์ใดก็ได้)
- **Frontend เรียก Web Service จากเครื่องใด**: กำหนดใน **`VITE_API_BASE_URL`** ก่อน build Frontend

### Deploy Scripts (PowerShell)

ในโฟลเดอร์ `scripts/` มีสคริปต์ช่วย Deploy สำหรับ IIS + MSSQL:

| Script | คำอธิบาย |
|--------|----------|
| **deploy-backend.ps1** | คัดลอก Backend ไปยัง path ที่กำหนด, npm install, รัน migration |
| **deploy-frontend-iis.ps1** | คัดลอกโฟลเดอร์ dist ไปยัง path ที่ IIS ใช้ |
| **deploy-iis-mssql.ps1** | รัน deploy ทั้ง Backend และ Frontend ตามพารามิเตอร์ |

ตัวอย่าง:

```powershell
cd scripts

# Deploy Backend ไป C:\TaxInvoice\backend
.\deploy-backend.ps1 -TargetPath "C:\TaxInvoice\backend" -RunMigrate

# Deploy Frontend ไป path ของ IIS
.\deploy-frontend-iis.ps1 -TargetPath "C:\TaxInvoice\frontend\dist"

# Deploy ทั้งหมด
.\deploy-iis-mssql.ps1 -Deploy all
```

ดูรายละเอียดใน `docs/INSTALLATION-GUIDE-IIS-MSSQL.md` และ `docs/DEPLOYMENT.md`

---

## 📝 Notes

- Binary packages are **platform-independent** (except Node.js version)
- Frontend binary can be deployed to **any web server** (IIS, Nginx, etc.)
- Backend binary requires **Node.js runtime** and **MSSQL** on target server
- Both packages are **ready to deploy** without additional compilation
- **Web service URL** is configurable via `VITE_API_BASE_URL` (set before frontend build)

---

**Last Updated:** 2026-01-31  
**Version:** 1.2 — Tester delivery: no source code (frontend dist only; backend dist + migrations + scripts)
