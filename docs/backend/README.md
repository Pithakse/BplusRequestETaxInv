# Tax Invoice System - Backend Reference (Docs Snapshot)

**หมายเหตุ:** โค้ดจริงอยู่ที่โฟลเดอร์ **`backend/`** ในรากโปรเจกต์ โฟลเดอร์ `docs/backend/` เป็น snapshot อ้างอิงสำหรับเอกสาร — โครงสร้างและ routes ล่าสุดดูที่ `backend/README.md` และ `docs/api-spec.yaml`  
**Migrations ล่าสุด:** 001–008 (รวม profile notify, phone, document upload, tourist VAT refunds) ดู `docs/DATABASE-SCHEMA.md` และ `docs/MIGRATION-AND-SCRIPTS.md`

Backend REST API implementation สำหรับระบบใบกำกับภาษี รองรับการเชื่อมต่อกับ Microsoft SQL Server

## 📁 Project Structure (อ้างอิง)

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
│   │   ├── users.routes.js   # User management routes
│   │   ├── buyers.routes.js  # Buyer management routes
│   │   ├── pos-stores.routes.js    # POS store routes
│   │   ├── invoice-requests.routes.js  # Invoice routes
│   │   ├── invoice-items.routes.js     # Invoice items routes
│   │   └── invoice-summaries.routes.js # Invoice summaries routes
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── user.service.js
│   │   ├── buyer.service.js
│   │   ├── pos-store.service.js
│   │   └── invoice.service.js
│   └── app.js                # Express app setup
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

## 📦 Dependencies

```json
{
  "dependencies": {
    "express": "^4.18.2",
    "mssql": "^10.0.1",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.2",
    "uuid": "^9.0.0",
    "cors": "^2.8.5",
    "helmet": "^7.1.0",
    "express-validator": "^7.0.1",
    "dotenv": "^16.3.1"
  },
  "devDependencies": {
    "nodemon": "^3.0.2"
  }
}
```
