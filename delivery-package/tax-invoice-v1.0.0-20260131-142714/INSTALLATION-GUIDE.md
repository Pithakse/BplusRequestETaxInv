# Binary Delivery Guide - Tax Invoice System

## 📦 Overview

เอกสารนี้อธิบายวิธีการสร้างและส่งมอบ Binary Packages สำหรับ Frontend และ Backend แยกกัน

---

## 🎯 Purpose

เพื่อความสะดวกในการส่งมอบ:
- **Frontend Binary** - Static files พร้อม deploy (ไม่ต้อง compile)
- **Backend Binary** - Source code + dependencies พร้อมรัน (ไม่ต้อง npm install)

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
├── dist/                 # Built static files (ready for deployment)
├── package.json          # Package metadata
├── README.md             # Package documentation
└── DEPLOYMENT.md         # Deployment instructions
```

### What's Included

- ✅ **Built static files** (`dist/`) - HTML, CSS, JS ที่ compile แล้ว
- ✅ **Configuration files** - `package.json`, `.env.example`
- ✅ **Documentation** - README, DEPLOYMENT guide

### What's NOT Included

- ❌ Source code (`src/`)
- ❌ `node_modules/` (ไม่จำเป็นเพราะเป็น static files)
- ❌ Development dependencies

### Size Estimate

- Typical size: **5-15 MB** (depends on assets)
- Compressed (zip): **2-5 MB**

---

## 📦 Backend Binary Package

### Contents

```
backend-binary/
├── src/                  # Source code
├── node_modules/         # Production dependencies only
├── package.json          # Package metadata
├── .env.example          # Environment template
├── README.md             # Package documentation
└── DEPLOYMENT.md         # Deployment instructions
```

### What's Included

- ✅ **Source code** (`src/`) - All route handlers, middleware, config
- ✅ **Production dependencies** (`node_modules/`) - Pre-installed
- ✅ **Configuration files** - `package.json`, `.env.example`
- ✅ **Documentation** - README, DEPLOYMENT guide

### What's NOT Included

- ❌ Development dependencies (nodemon, etc.)
- ❌ Test files
- ❌ Git history

### Size Estimate

- Typical size: **50-100 MB** (includes node_modules)
- Compressed (zip): **15-30 MB**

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

### Package Verification

- [ ] Frontend `dist/` contains built files
- [ ] Backend `src/` contains all source files
- [ ] Backend `node_modules/` contains production dependencies
- [ ] README files are present and accurate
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

### Backend

```bash
cd backend
npm install --production
# Copy src/, node_modules/, package.json, .env.example, README.md
# to delivery/backend-binary/
```

---

## 📚 Installation Instructions for Recipients

### Frontend Installation

1. Extract `frontend-binary-*.zip`
2. Copy `dist/` contents to web server
3. Configure web server for SPA routing
4. Set environment variables (if needed, rebuild required)

See `frontend-binary/DEPLOYMENT.md` for detailed steps.

### Backend Installation

1. Extract `backend-binary-*.zip`
2. Copy to server location
3. Configure `.env` file
4. Run migrations: `npm run migrate`
5. Start server: `npm start`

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

**Last Updated:** 2026-01-28  
**Version:** 1.1
