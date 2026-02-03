# Tax Invoice System - Backend Reference Implementation

Backend REST API implementation สำหรับระบบใบกำกับภาษี รองรับการเชื่อมต่อกับ Microsoft SQL Server

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/
│   │   └── database.js       # MSSQL connection config
│   ├── middleware/
│   │   ├── auth.js           # JWT authentication
│   │   └── validation.js     # Request validation
│   ├── routes/
│   │   ├── auth.routes.js    # Authentication routes
│   │   ├── admin.routes.js   # Admin setup routes
│   │   ├── users.routes.js  # User management routes
│   │   ├── profile.routes.js # Profile / notify-settings
│   │   ├── buyers.routes.js  # Buyer management routes
│   │   ├── pos-stores.routes.js # POS store routes
│   │   ├── short-invoices.routes.js # Short invoice check / status
│   │   ├── invoice-requests.routes.js # Invoice routes
│   │   ├── invoice-items.routes.js # Invoice items routes
│   │   ├── invoice-summaries.routes.js # Invoice summaries routes
│   │   ├── tourist-vat-refunds.routes.js # e-VAT Refund (Tourist) routes
│   │   ├── registry.routes.js # DBD / RD lookup
│   │   └── public.routes.js  # Public request-document download
│   ├── jobs/
│   │   └── daily-notify.job.js # Daily LINE/Email/SMS notify
│   ├── services/
│   │   └── notify.service.js # Line OA, Email, SMS Web Hook
│   ├── migrations/          # 001–008 SQL migrations
│   │   └── run.js           # Migration runner
│   └── app.js
├── .env.example
├── package.json
└── README.md
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your MSSQL connection details
```

### 3. Run Database Migrations

```bash
npm run migrate
```

รัน migrations 001–008 ตามลำดับ (ดู `docs/DATABASE-SCHEMA.md` และ `docs/MIGRATION-AND-SCRIPTS.md`)

### 4. Start Server

```bash
# Development
npm run dev

# Production
npm start
```

## 🔧 Environment Variables

```env
# Server
PORT=3001
NODE_ENV=development

# MSSQL Database
DB_HOST=localhost
DB_PORT=1433
DB_USER=sa
DB_PASSWORD=your_password
DB_NAME=tax_invoice_db

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d

# Admin Setup (for first-time setup security)
ADMIN_SETUP_KEY=your-secure-setup-key
```

## 📚 API Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| **Auth** |
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | User login | No |
| POST | `/api/auth/logout` | User logout | Yes |
| GET | `/api/auth/session` | Get current session | Yes |
| **Admin** |
| GET | `/api/admin/check` | Check if admin exists | No |
| POST | `/api/admin/setup` | Setup first admin | No |
| **Users** |
| GET | `/api/users` | Get all users with roles | Admin |
| GET | `/api/users/:userId` | Get user by ID | Yes |
| GET | `/api/users/:userId/role` | Get user role | Yes |
| POST | `/api/users/:userId/roles` | Add role to user | Admin |
| DELETE | `/api/users/:userId/roles` | Remove role from user | Admin |
| **Buyers** |
| GET | `/api/buyers/search` | Search buyers | No |
| GET | `/api/buyers/:id` | Get buyer by ID | No |
| POST | `/api/buyers` | Create buyer | No |
| **POS Stores** |
| GET | `/api/pos-stores` | Get all stores | Yes |
| POST | `/api/pos-stores` | Create store | Admin |
| GET | `/api/pos-stores/validate/:posTaxId/:branchNo` | Validate store | No |
| GET | `/api/pos-stores/:posTaxId/:branchNo` | Get store info | No |
| PUT | `/api/pos-stores/:storeId` | Update store | Yes |
| DELETE | `/api/pos-stores/:storeId` | Delete store | Admin |
| **Invoice Requests** |
| GET | `/api/invoice-requests` | Get invoice requests | Yes |
| POST | `/api/invoice-requests` | Create invoice request | No |
| GET | `/api/invoice-requests/:id` | Get by ID | Yes |
| PUT | `/api/invoice-requests/:id` | Update request | Yes |
| **Invoice Items** |
| GET | `/api/invoice-requests/:invoiceId/items` | Get items | Yes |
| GET | `/api/invoice-items/:itemId` | Get item by ID | Yes |
| PUT | `/api/invoice-items/:itemId` | Update item | Yes |
| DELETE | `/api/invoice-items/:itemId` | Delete item | Yes |
| **Invoice Summaries** |
| GET | `/api/invoice-requests/:invoiceId/summary` | Get summary | Yes |
| PUT | `/api/invoice-summaries/:summaryId` | Update summary | Yes |
| **Short Invoices** |
| GET | `/api/short-invoices/check` | Check if exists | No |
| GET | `/api/short-invoices/status` | Request status (QR rescan) | No |
| **Profile** |
| GET | `/api/profile/notify-settings` | Get notify settings | Yes |
| PATCH | `/api/profile/notify-settings` | Update notify events / phone | Yes |
| **Tourist VAT Refunds** |
| GET | `/api/tourist-vat-refunds` | List e-VAT refunds | Yes |
| POST | `/api/tourist-vat-refunds` | Create e-VAT refund | No |
| GET | `/api/tourist-vat-refunds/:id` | Get by ID | Yes |
| GET | `/api/tourist-vat-refunds/:id/full` | Get full data | Yes |
| PUT | `/api/tourist-vat-refunds/:id` | Update | Yes |
| POST | `/api/tourist-vat-refunds/:id/document` | Upload document | Yes |
| **Registry** |
| POST | `/api/registry/dbd-lookup` | DBD company lookup | No |
| POST | `/api/registry/rd-vat-lookup` | RD VAT lookup | No |
| **Public** |
| GET | `/api/public/request-document` | Download document (no auth) | No |

## 🔐 First-Time Admin Setup

เมื่อติดตั้งระบบใหม่และฐานข้อมูลว่าง:

1. เรียก `GET /api/admin/check` เพื่อตรวจสอบว่ามี admin หรือยัง
2. ถ้ายังไม่มี เรียก `POST /api/admin/setup` เพื่อสร้าง admin คนแรก

```bash
# Check if admin exists
curl http://localhost:3001/api/admin/check

# Setup first admin
curl -X POST http://localhost:3001/api/admin/setup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "securepassword123",
    "fullName": "System Admin"
  }'
```

## 📜 Scripts

| Script | Description |
|--------|-------------|
| `npm start` | Start API server |
| `npm run dev` | Start with nodemon |
| `npm run migrate` | Run DB migrations (001–008) |
| `npm run daily-notify` | Run daily notify job (LINE/Email/SMS); use with cron |

## 📦 Dependencies

- express, mssql, bcryptjs, jsonwebtoken, uuid, cors, helmet, express-validator, dotenv, multer, nodemailer
- See `package.json` and `backend/.env.example` for env vars (DB, JWT, LINE, SMTP, SMS_WEBHOOK_URL, etc.)
