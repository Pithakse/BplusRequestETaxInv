# tax-invoice - Binary Delivery Package

## 📦 Package Information

- **Version:** 1.0.0
- **Build Date:** 20260131-191358 (2026-01-31 19:13:58)
- **Node.js Required:** 18+
- **MSSQL Required:** 2019+

## 📁 Package Contents

### Binary Packages

1. **\$FrontendZipName\** (2.8 MB)
   - Frontend static files (ready for deployment)
   - Contains: Built React application, documentation

2. **\$BackendZipName\** (15.28 MB)
   - Backend runtime (no source code): dist/app.js, migrations, scripts, node_modules
   - Contains: Express API bundle, MSSQL migrations, documentation

### Documentation

- **\INSTALLATION-GUIDE.md\** - Complete installation guide (English)
- **\BINARY-PREPARATION-GUIDE-TH.md\** - Preparation guide (Thai)
- **\QUICK-START.md\** - Quick start guide
- **\CHANGELOG.md\** - Version changelog (if available)
- **\mssql-schema.sql\** - Database schema (if available)
- **\NOTIFY-SETTINGS.md\** - Notification settings guide
- **\AUTH-PROVIDER-CONFIG.md\** - Authentication provider configuration
- **\pi-spec.yaml\** - OpenAPI specification
- **\migrations/\** - SQL migrations 001–009 (for reference; backend ZIP includes migrations)

## 🚀 Quick Start

### 1. Extract Packages

\\\ash
# Extract Frontend
unzip tax-invoice-frontend-v1.0.0-20260131-191358.zip
cd frontend-binary

# Extract Backend
unzip tax-invoice-backend-v1.0.0-20260131-191358.zip
cd backend-binary
\\\

### 2. Install Frontend

See \rontend-binary/DEPLOYMENT.md\ for detailed instructions.

**Quick steps:**
- Copy \dist/\ contents to web server
- Configure SPA routing
- Set environment variables (if needed)

### 3. Install Backend

See \ackend-binary/DEPLOYMENT.md\ for detailed instructions.

**Quick steps:**
1. Configure \.env\ from \.env.example\
   - Set database connection (DB_HOST, DB_USER, DB_PASSWORD, DB_NAME)
   - Set JWT_SECRET
   - Configure SMTP (if using email notifications)
   - Set SYSTEM_OWNER_LINE_NOTIFY_TOKEN and SYSTEM_OWNER_EMAIL (optional)
2. Run migrations: \
pm run migrate\
   - This will run all migrations including 007_add_request_document.sql
3. Create uploads directory: \mkdir uploads\documents\invoice uploads\documents\tourist\
4. Start server: \
pm start\
5. Setup admin: \POST /api/admin/setup\
6. Configure cron job for daily notifications (see NOTIFY-SETTINGS.md)

## 📋 System Requirements

### Frontend
- Web server (Nginx, IIS, Apache) หรือ
- Node.js static server

### Backend
- Node.js 18+
- MSSQL Server 2019+
- Windows/Linux server
- Disk space for document uploads (recommended: 1GB+)

## 🔐 Security Notes

- **Never commit \.env\ files** with real credentials
- Use \.env.example\ as template only
- Change default passwords immediately
- Use strong JWT_SECRET in production

## 📞 Support

For detailed documentation:
- See \INSTALLATION-GUIDE.md\ for complete guide
- See \QUICK-START.md\ for quick reference
- See \BINARY-PREPARATION-GUIDE-TH.md\ for Thai guide

## ✅ Verification

After installation, verify:

1. **Frontend:** Open in browser, check console for errors
2. **Backend:** \curl http://localhost:3001/health\
3. **Database:** Run migrations successfully
4. **Admin:** Create first admin account

---

**Package Created:** 2026-01-31 19:13:58
**Build System:** PowerShell Script
