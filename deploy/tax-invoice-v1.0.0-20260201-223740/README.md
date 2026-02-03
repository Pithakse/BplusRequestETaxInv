# tax-invoice - Binary Delivery Package

## ðŸ“¦ Package Information

- **Version:** 1.0.0
- **Build Date:** 20260201-223740 (2026-02-01 22:37:40)
- **Node.js Required:** 18+
- **MSSQL Required:** 2019+

## ðŸ“ Package Contents

### Binary Packages (ZIP files â€” à¸­à¸¢à¸¹à¹ˆà¸£à¸°à¸”à¸±à¸šà¹€à¸”à¸µà¸¢à¸§à¸à¸±à¸™à¸à¸±à¸šà¹€à¸­à¸à¸ªà¸²à¸£à¸™à¸µà¹‰)

1. **\$FrontendZipName\** (1.41 MB)
   - Frontend static files + web.config (IIS SPA rewrite)
   - à¹„à¸¡à¹ˆà¸£à¸§à¸¡ src, node_modules, package.json, vite.config

2. **\$BackendZipName\** (0.07 MB)
   - Backend: dist, migrations, scripts, package.json
   - à¹„à¸¡à¹ˆà¸£à¸§à¸¡ src, node_modules â€” à¸£à¸±à¸™ \
pm ci\ à¸«à¸¥à¸±à¸‡à¹à¸•à¸à¹„à¸Ÿà¸¥à¹Œ

### Documentation

| à¹„à¸Ÿà¸¥à¹Œ | à¸£à¸²à¸¢à¸¥à¸°à¹€à¸­à¸µà¸¢à¸” |
|------|-------------|
| **INSTALLATION-GUIDE.md** | à¸„à¸¹à¹ˆà¸¡à¸·à¸­à¸à¸²à¸£à¸•à¸´à¸”à¸•à¸±à¹‰à¸‡à¹à¸šà¸šà¹€à¸•à¹‡à¸¡ |
| **BINARY-PREPARATION-GUIDE-TH.md** | à¸„à¸¹à¹ˆà¸¡à¸·à¸­à¹€à¸•à¸£à¸µà¸¢à¸¡ Binary (à¸ à¸²à¸©à¸²à¹„à¸—à¸¢) |
| **QUICK-START.md** | à¸„à¸¹à¹ˆà¸¡à¸·à¸­à¸”à¹ˆà¸§à¸™ |
| **INSTALLATION-GUIDE-IIS-MSSQL.md** | à¸•à¸´à¸”à¸•à¸±à¹‰à¸‡à¸šà¸™ IIS + MSSQL |
| **USER-MANUAL.md** | à¸„à¸¹à¹ˆà¸¡à¸·à¸­à¸œà¸¹à¹‰à¹ƒà¸Šà¹‰à¸‡à¸²à¸™ |
| **TESTING-GUIDE.md** | à¸„à¸¹à¹ˆà¸¡à¸·à¸­à¸—à¸”à¸ªà¸­à¸šà¸£à¸°à¸šà¸š |
| **DEPLOYMENT.md** | à¸„à¸¹à¹ˆà¸¡à¸·à¸­ Deploy |
| **mssql-schema.sql** | DDL |
| **api-spec.yaml** | OpenAPI |
| **migrations/** | SQL migrations 001â€“009 |
| **DELIVERY-CHECKLIST.md** | Checklist à¸à¹ˆà¸­à¸™à¸ªà¹ˆà¸‡à¸¡à¸­à¸š |

## ðŸš€ Quick Deploy

### Frontend (IIS)
1. à¹à¸•à¸ \$FrontendZipName\ à¹„à¸›à¸¢à¸±à¸‡ document root
2. web.config à¸žà¸£à¹‰à¸­à¸¡ SPA rewrite à¹„à¸› index.html

### Backend
1. à¹à¸•à¸ \$BackendZipName\ à¹„à¸›à¸¢à¸±à¸‡ Server
2. \copy .env.example .env\ à¹à¸¥à¹‰à¸§à¹à¸à¹‰à¸„à¹ˆà¸²
3. \
pm ci\ â†’ \
pm run migrate\ â†’ \
pm start\

---

**Package Created:** 2026-02-01 22:37:40
