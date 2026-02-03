# Tax Invoice System - Frontend

Frontend application สำหรับระบบขอใบกำกับภาษีอิเล็กทรอนิกส์ (e-Tax Invoice)

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your configuration
```

### 3. Start Development Server

```bash
npm run dev
```

Frontend จะรันที่ `http://localhost:8080`

### 4. Build for Production

```bash
npm run build
```

Output จะอยู่ที่ `frontend/dist/`

## 📁 Project Structure

```
frontend/
├── src/
│   ├── components/    # React components
│   ├── pages/         # Page components
│   ├── services/      # API services
│   ├── contexts/      # React contexts
│   ├── adapters/      # Backend adapters
│   ├── lib/           # Utilities
│   └── types/         # TypeScript types
├── public/            # Static assets
├── package.json
└── vite.config.ts
```

## 🔧 Environment Variables

```env
# ระบบใช้ Express + MSSQL เท่านั้น
VITE_API_BASE_URL=http://localhost:3001   # URL ของ Backend (Express)
VITE_LIFF_ID=...                         # LINE LIFF ID (ถ้าใช้)
```

ดูรายละเอียดใน `docs/EXPRESS-MSSQL-ONLY.md`

## 📦 Build Output

เมื่อรัน `npm run build` จะได้:
- `dist/` - Static files สำหรับ deploy ไปยัง web server (Nginx, IIS, etc.)

## 🔗 Backend Integration

- **ค่าเริ่มต้น**: ใช้ **Express + MSSQL** เท่านั้น (ไม่มี Edge / Supabase)
- Frontend เรียก Backend ผ่าน `VITE_API_BASE_URL` (เช่น `http://localhost:3001/api/...`)
