# Frontend/Backend Separation Guide

## 📋 Overview

เอกสารนี้อธิบายการแยก Frontend และ Backend ออกมาชัดเจนเพื่อความสะดวกในการส่งมอบ Binary Packages

---

## 🎯 Purpose

1. **แยก Frontend/Backend ชัดเจน** - แต่ละส่วนอยู่ในโฟลเดอร์ของตัวเอง
2. **สะดวกในการส่งมอบ Binary** - สามารถสร้าง binary package แยกกันได้
3. **ง่ายต่อการ Deploy** - แต่ละส่วน deploy ได้อิสระ

---

## 📁 New Structure

### Before (Old Structure)

```
BplusRequestETaxInv/
├── src/              # Frontend mixed with root
├── public/           # Frontend assets
├── package.json      # Frontend dependencies
├── backend/          # Backend
└── docs/             # Documentation
```

### After (New Structure)

```
BplusRequestETaxInv/
├── frontend/         # Frontend (แยกชัดเจน)
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
│
├── backend/          # Backend (แยกชัดเจน)
│   ├── src/
│   ├── package.json
│   └── README.md
│
├── scripts/          # Build scripts
│   ├── build-frontend-binary.ps1
│   ├── build-backend-binary.ps1
│   └── build-all-binaries.ps1
│
└── docs/             # Documentation
```

---

## 🔄 Migration Summary

### Files Moved

| From | To | Type |
|------|-----|------|
| `src/` | `frontend/src/` | Frontend source |
| `public/` | `frontend/public/` | Frontend assets |
| `package.json` | `frontend/package.json` | Frontend config |
| `vite.config.ts` | `frontend/vite.config.ts` | Frontend config |
| `tsconfig.json` | `frontend/tsconfig.json` | Frontend config |
| `tailwind.config.ts` | `frontend/tailwind.config.ts` | Frontend config |
| `index.html` | `frontend/index.html` | Frontend entry |
| `components.json` | `frontend/components.json` | Frontend config |
| `eslint.config.js` | `frontend/eslint.config.js` | Frontend config |
| `postcss.config.js` | `frontend/postcss.config.js` | Frontend config |

### Files Unchanged

- `backend/` - Already separated
- `docs/` - Documentation remains at root
- `supabase/` - Supabase config (optional)

---

## 🚀 Development Workflow

### Frontend Development

```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:8080
```

### Backend Development

```bash
cd backend
npm install
npm run dev
# Runs on http://localhost:3001
```

### Full Stack Development

**Terminal 1:**
```bash
cd backend
npm run dev
```

**Terminal 2:**
```bash
cd frontend
npm run dev
```

---

## 📦 Binary Package Creation

### Frontend Binary

```powershell
cd scripts
.\build-frontend-binary.ps1
```

**Output:** `delivery/frontend-binary/`
- `dist/` - Built static files
- `package.json` - Metadata
- `README.md` - Documentation
- `DEPLOYMENT.md` - Deployment guide

### Backend Binary

```powershell
cd scripts
.\build-backend-binary.ps1
```

**Output:** `delivery/backend-binary/`
- `src/` - Source code
- `node_modules/` - Production dependencies
- `package.json` - Metadata
- `README.md` - Documentation
- `DEPLOYMENT.md` - Deployment guide

### Build All

```powershell
cd scripts
.\build-all-binaries.ps1
```

---

## 🔧 Configuration Updates

### Path Aliases

All path aliases remain the same:
- `@/` → `frontend/src/` (in frontend context)
- TypeScript paths configured in `frontend/tsconfig.json`

### Environment Variables

Frontend `.env`:
```env
VITE_USE_API=true
VITE_API_BASE_URL=http://localhost:3001/api
```

Backend `.env`:
```env
PORT=3001
DB_HOST=localhost
DB_NAME=tax_invoice_db
```

---

## 📚 Documentation Updates

### Updated Files

- `README.md` - Updated paths and structure
- `PROJECT-STRUCTURE.md` - Reflects new structure
- `BINARY-DELIVERY-GUIDE.md` - Binary packaging guide
- `frontend/README.md` - Frontend-specific guide
- `backend/README.md` - Backend-specific guide

### New Files

- `docs/FRONTEND-BACKEND-SEPARATION.md` - This file
- `scripts/build-*.ps1` - Build scripts

---

## ✅ Benefits

1. **Clear Separation** - Frontend และ Backend แยกชัดเจน
2. **Independent Deployment** - Deploy แต่ละส่วนได้อิสระ
3. **Easy Binary Delivery** - สร้าง binary package แยกกันได้
4. **Better Organization** - โครงสร้างโปรเจกต์ชัดเจนขึ้น
5. **Team Collaboration** - Frontend และ Backend teams ทำงานแยกกันได้

---

## 🔍 Verification

### Check Frontend Structure

```bash
cd frontend
ls -la
# Should see: src/, public/, package.json, vite.config.ts, etc.
```

### Check Backend Structure

```bash
cd backend
ls -la
# Should see: src/, package.json, README.md, etc.
```

### Test Builds

```bash
# Frontend
cd frontend
npm run build
# Should create dist/ directory

# Backend
cd backend
npm start
# Should start server on port 3001
```

---

## 📝 Notes

- **No Code Changes Required** - การย้ายไฟล์ไม่กระทบการทำงานของโค้ด
- **Path Aliases Unchanged** - `@/` alias ยังใช้ได้เหมือนเดิม
- **Environment Variables** - ยังใช้เหมือนเดิม แต่อยู่ในโฟลเดอร์ที่ถูกต้อง
- **Git History** - Git จะ track การย้ายไฟล์เป็น rename

---

**Last Updated:** 2026-01-23  
**Version:** 1.0
