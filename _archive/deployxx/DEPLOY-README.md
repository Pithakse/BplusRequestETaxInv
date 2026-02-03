# Production Deployment Package
# tax-invoice v1.0.0

**Build Date:** 20260201-110759 (2026-02-01 11:07:59)

## Contents

### ZIP Files (in zips/)

| File | Size | Contents |
|------|------|----------|
| tax-invoice-frontend-v1.0.0-20260201-110759.zip | 1.4 MB | Frontend static files + web.config (IIS SPA rewrite) |
| tax-invoice-backend-v1.0.0-20260201-110759.zip | 0.07 MB | Backend dist, migrations, scripts, package.json. Run 
pm ci after extract. |

### Exclusion Rules (à¹„à¸¡à¹ˆà¸£à¸§à¸¡à¹ƒà¸™ ZIP)
- src, node_modules, .git, .env
- Frontend: package.json, vite.config.*
- Backend: node_modules (à¸£à¸±à¸™ 
pm ci à¸«à¸¥à¸±à¸‡à¹à¸•à¸à¹„à¸Ÿà¸¥à¹Œ)

## Quick Deploy

### Frontend (IIS)
1. à¹à¸•à¸ $FrontendZipName à¹„à¸›à¸¢à¸±à¸‡à¹‚à¸Ÿà¸¥à¹€à¸”à¸­à¸£à¹Œà¸—à¸µà¹ˆà¹€à¸›à¹‡à¸™ document root
2. à¸•à¸±à¹‰à¸‡à¸„à¹ˆà¸² IIS Application à¸Šà¸µà¹‰à¹„à¸›à¸—à¸µà¹ˆà¹‚à¸Ÿà¸¥à¹€à¸”à¸­à¸£à¹Œà¸™à¸±à¹‰à¸™
3. web.config à¸žà¸£à¹‰à¸­à¸¡ SPA rewrite à¹„à¸› index.html

### Backend
1. à¹à¸•à¸ $BackendZipName à¹„à¸›à¸¢à¸±à¸‡ Server
2. copy .env.example .env à¹à¸¥à¹‰à¸§à¹à¸à¹‰à¸„à¹ˆà¸² DB, JWT
3. 
pm ci
4. 
pm run migrate
5. 
pm start

## Documentation

- **USER-MANUAL.md** - à¸„à¸¹à¹ˆà¸¡à¸·à¸­à¸œà¸¹à¹‰à¹ƒà¸Šà¹‰à¸‡à¸²à¸™
- **TESTING-GUIDE.md** - à¸„à¸¹à¹ˆà¸¡à¸·à¸­à¸—à¸”à¸ªà¸­à¸šà¸£à¸°à¸šà¸š
- **DEPLOYMENT.md** - à¸„à¸¹à¹ˆà¸¡à¸·à¸­ Deploy
- **INSTALLATION-GUIDE-IIS-MSSQL.md** - à¸•à¸´à¸”à¸•à¸±à¹‰à¸‡à¸šà¸™ IIS + MSSQL
- **mssql-schema.sql** - DDL
- **api-spec.yaml** - OpenAPI
- **migrations/** - SQL migrations 001-009
