# คู่มือการเตรียมส่งมอบ Binary - Tax Invoice System

## 📋 สารบัญ

1. [ภาพรวม](#ภาพรวม)
2. [ข้อกำหนดเบื้องต้น](#ข้อกำหนดเบื้องต้น)
3. [การเตรียม Frontend Binary](#การเตรียม-frontend-binary)
4. [การเตรียม Backend Binary](#การเตรียม-backend-binary)
5. [การตรวจสอบก่อนส่งมอบ](#การตรวจสอบก่อนส่งมอบ)
6. [การจัดส่ง](#การจัดส่ง)
7. [คู่มือการติดตั้งสำหรับผู้รับมอบ](#คู่มือการติดตั้งสำหรับผู้รับมอบ)

---

## ภาพรวม

คู่มือนี้ใช้สำหรับการเตรียม Binary Packages เพื่อส่งมอบให้กับ **Tester หรือลูกค้า** โดยแยกเป็น 2 ส่วน:

- **Frontend Binary** - เฉพาะไฟล์ static ที่ build แล้ว (dist/) — **ไม่ส่ง source code**
- **Backend Binary** - เฉพาะ runtime: dist/app.js (bundle) + migrations + scripts — **ไม่ส่ง source code และไม่รวม node_modules** (ผู้รับรัน `npm ci` หลังแตกไฟล์)

**ชุดส่ง Tester: ต้องไม่ส่ง source code** — ใช้สคริปต์ `scripts/build-backend-binary.ps1` (ค่าเริ่มต้นจะ bundle backend เป็น dist/app.js และไม่รวมโฟลเดอร์ src/)

**หมายเหตุ:** ระบบใช้ **Express + MSSQL** เท่านั้น (ไม่มี Edge / Supabase)  
ตำแหน่งติดตั้ง Web Service กำหนดได้ที่ Backend; Frontend กำหนด URL ของ Web Service ได้ใน **`VITE_API_BASE_URL`** ก่อน build (ดู `docs/FRONTEND-API-URL-CONFIG.md`, `docs/DEPLOYMENT.md`, `docs/INSTALLATION-GUIDE-IIS-MSSQL.md`)

---

## ข้อกำหนดเบื้องต้น

### เครื่องมือที่ต้องมี

- **Node.js** เวอร์ชัน 18 หรือสูงกว่า
- **NPM** เวอร์ชัน 9 หรือสูงกว่า
- **PowerShell** (Windows) หรือ **Bash** (Linux/Mac)
- **Git** (สำหรับตรวจสอบ version)

### ตรวจสอบเวอร์ชัน

```powershell
# ตรวจสอบ Node.js
node --version
# ควรได้: v18.x.x หรือสูงกว่า

# ตรวจสอบ NPM
npm --version
# ควรได้: 9.x.x หรือสูงกว่า
```

---

## การเตรียม Frontend Binary

### ขั้นตอนที่ 1: ตรวจสอบสภาพแวดล้อม

```powershell
# ไปที่โฟลเดอร์ frontend
cd frontend

# ตรวจสอบว่าไฟล์ครบถ้วน
Test-Path src, public, package.json, vite.config.ts
# ควรได้: True ทั้งหมด
```

### ขั้นตอนที่ 2: ติดตั้ง Dependencies

```powershell
# ติดตั้ง dependencies (รวม dev dependencies สำหรับ build)
npm install

# ตรวจสอบว่าไม่มี errors
if ($LASTEXITCODE -ne 0) {
    Write-Host "ติดตั้ง dependencies ล้มเหลว!" -ForegroundColor Red
    exit 1
}
```

### ขั้นตอนที่ 3: ตรวจสอบ Environment Variables

```powershell
# ตรวจสอบไฟล์ .env.example
Get-Content .env.example

# ตรวจสอบว่าไม่มี .env ที่มี credentials จริง
if (Test-Path .env) {
    Write-Host "คำเตือน: พบไฟล์ .env - ตรวจสอบว่าไม่มี credentials จริง" -ForegroundColor Yellow
}
```

**สำคัญ:** ต้องแน่ใจว่า `.env.example` ไม่มี credentials จริง

### ขั้นตอนที่ 4: Build Frontend

```powershell
# Build สำหรับ production
npm run build

# ตรวจสอบว่า build สำเร็จ
if ($LASTEXITCODE -ne 0) {
    Write-Host "Build ล้มเหลว!" -ForegroundColor Red
    exit 1
}

# ตรวจสอบว่า dist/ ถูกสร้างขึ้น
if (-not (Test-Path dist)) {
    Write-Host "ไม่พบโฟลเดอร์ dist/" -ForegroundColor Red
    exit 1
}

# ตรวจสอบขนาดไฟล์
$distSize = (Get-ChildItem dist -Recurse | Measure-Object -Property Length -Sum).Sum / 1MB
Write-Host "ขนาด dist/: $([math]::Round($distSize, 2)) MB" -ForegroundColor Green
```

### ขั้นตอนที่ 5: ใช้ Build Script

```powershell
# กลับไปที่ root directory
cd ..

# รัน build script
cd scripts
.\build-frontend-binary.ps1

# หรือระบุ output directory
.\build-frontend-binary.ps1 -OutputDir "delivery/frontend-v1.0.0"
```

### ขั้นตอนที่ 6: ตรวจสอบ Frontend Binary Package

```powershell
# ตรวจสอบโครงสร้าง
cd ..\delivery\frontend-binary
Get-ChildItem -Recurse | Select-Object FullName

# ควรมี (ชุดส่ง Tester – ไม่มี src, package.json, node_modules):
# - index.html, assets/ (built files ที่ root)
# - dist/ (ชุดเดียวกัน)
# - web.config (IIS SPA rewrite)
# - README.md, DEPLOYMENT.md
# - .env.example (ถ้ามี)
```

### ขั้นตอนที่ 7: ทดสอบ Frontend Binary

```powershell
# ทดสอบว่าไฟล์ใน dist/ ใช้งานได้
cd dist
# เปิด index.html ใน browser หรือใช้ local server
# เช่น: python -m http.server 8000
```

---

## การเตรียม Backend Binary

### ขั้นตอนที่ 1: ตรวจสอบสภาพแวดล้อม

```powershell
# ไปที่โฟลเดอร์ backend
cd backend

# ตรวจสอบว่าไฟล์ครบถ้วน
Test-Path src, package.json, .env.example
# ควรได้: True ทั้งหมด
```

### ขั้นตอนที่ 2: ติดตั้ง Dependencies (รวม dev สำหรับ bundle)

```powershell
# ติดตั้ง dependencies (รวม esbuild สำหรับ bundle)
npm install
# หรือ npm ci

# ตรวจสอบว่าไม่มี errors
if ($LASTEXITCODE -ne 0) {
    Write-Host "ติดตั้ง dependencies ล้มเหลว!" -ForegroundColor Red
    exit 1
}
```

### ขั้นตอนที่ 3: ตรวจสอบ Source Code

```powershell
# ตรวจสอบว่าไม่มี credentials hardcode ใน source code
Select-String -Path "src\**\*.js" -Pattern "password.*=.*['\"].*['\"]" -CaseSensitive:$false
Select-String -Path "src\**\*.js" -Pattern "secret.*=.*['\"].*['\"]" -CaseSensitive:$false
Select-String -Path "src\**\*.js" -Pattern "api.*key.*=.*['\"].*['\"]" -CaseSensitive:$false

# ถ้าพบ ให้ตรวจสอบและแก้ไข
```

### ขั้นตอนที่ 4: ตรวจสอบ Environment Variables

```powershell
# ตรวจสอบไฟล์ .env.example
Get-Content .env.example

# ตรวจสอบว่าไม่มี .env ที่มี credentials จริง
if (Test-Path .env) {
    Write-Host "คำเตือน: พบไฟล์ .env - อย่าลืมลบก่อนส่งมอบ!" -ForegroundColor Red
    Write-Host "ใช้เฉพาะ .env.example เท่านั้น" -ForegroundColor Yellow
}
```

**สำคัญ:** 
- ต้องลบ `.env` ที่มี credentials จริงก่อนส่งมอบ
- ใช้เฉพาะ `.env.example` ที่มี placeholders

### ขั้นตอนที่ 5: ตรวจสอบ Migration Scripts

```powershell
# ตรวจสอบว่า migration scripts ครบถ้วน
Get-ChildItem src\migrations\*.sql | Select-Object Name

# ควรมี:
# - 001_initial_schema.sql
# - 002_add_admin_approval.sql
# - 003_add_invoice_mode_to_pos_stores.sql
# - 004_add_tourist_vat_refunds.sql
# - run.js
```

### ขั้นตอนที่ 6: ใช้ Build Script (No Source – for Tester)

```powershell
# กลับไปที่ root directory
cd ..

# รัน build script (ค่าเริ่มต้น: ไม่ส่ง source — bundle เป็น dist/app.js)
cd scripts
.\build-backend-binary.ps1

# หรือระบุ output directory
.\build-backend-binary.ps1 -OutputDir "delivery/backend-v1.0.0"

# ถ้าต้องการชุดมี source (ไม่แนะนำสำหรับ Tester): -IncludeSource
.\build-backend-binary.ps1 -IncludeSource
```

### ขั้นตอนที่ 7: ตรวจสอบ Backend Binary Package (No Source)

```powershell
# ตรวจสอบโครงสร้าง
cd ..\delivery\backend-binary
Get-ChildItem -Recurse -Depth 1 | Select-Object FullName

# ควรมี (ชุดส่ง Tester – ไม่มี src/ และ node_modules):
# - dist/app.js (bundle)
# - migrations/*.sql (001–009)
# - scripts/run-migrate.js
# - package.json, package-lock.json, README.md, DEPLOYMENT.md, .env.example
# - ผู้รับรัน npm ci หลังแตกไฟล์เพื่อติดตั้ง dependencies
```

### ขั้นตอนที่ 8: ทดสอบ Backend Binary

```powershell
# ทดสอบว่า package ใช้งานได้
# 1. Copy ไปที่ location ใหม่
# 2. สร้าง .env จาก .env.example
# 3. รัน migrations
npm run migrate

# 4. ทดสอบ start server
npm start

# 5. ทดสอบ health endpoint
curl http://localhost:3001/health
# ควรได้: {"status":"ok","timestamp":"..."}
```

---

## การตรวจสอบก่อนส่งมอบ

### Checklist สำหรับ Frontend Binary

- [ ] **Build สำเร็จ** - `dist/` มีไฟล์ครบถ้วน
- [ ] **ไม่มี Source Code** - ไม่มี `src/` ใน package
- [ ] **ไม่มี node_modules** - ไม่จำเป็นสำหรับ static files
- [ ] **มี Documentation** - README.md, DEPLOYMENT.md
- [ ] **มี .env.example** - Template สำหรับ environment variables
- [ ] **ขนาดเหมาะสม** - ไม่เกิน 50 MB (uncompressed)
- [ ] **ทดสอบแล้ว** - เปิดใน browser หรือ local server ได้

### Checklist สำหรับ Backend Binary (No Source – Tester)

- [ ] **ไม่มี Source Code** - ไม่มีโฟลเดอร์ `src/`
- [ ] **มี Bundle** - `dist/app.js` มีอยู่
- [ ] **Migrations ครบ** - `migrations/*.sql` 001–009
- [ ] **มี Migration Runner** - `scripts/run-migrate.js`
- [ ] **Dependencies ติดตั้งแล้ว** - `node_modules/` มี production dependencies
- [ ] **ไม่มี .env จริง** - มีเฉพาะ `.env.example`
- [ ] **มี Documentation** - README.md, DEPLOYMENT.md
- [ ] **ขนาดเหมาะสม** - ไม่เกิน 150 MB (uncompressed)
- [ ] **ทดสอบแล้ว** - รัน `npm run migrate` และ `npm start` ได้

### Security Checklist

- [ ] **ไม่มี Credentials** - ไม่มี password, API keys, secrets ใน package
- [ ] **.env.example ปลอดภัย** - มีเฉพาะ placeholders
- [ ] **ไม่มี Git History** - ไม่มี `.git/` directory
- [ ] **ไม่มี Log Files** - ไม่มี `*.log` files
- [ ] **ไม่มี Temporary Files** - ไม่มี `*.tmp`, `*.bak` files

---

## การจัดส่ง

### ขั้นตอนที่ 1: สร้าง ZIP Archives

```powershell
# สร้าง ZIP สำหรับ Frontend
cd delivery
Compress-Archive -Path frontend-binary\* -DestinationPath frontend-binary-v1.0.0-20260123.zip -Force

# สร้าง ZIP สำหรับ Backend
Compress-Archive -Path backend-binary\* -DestinationPath backend-binary-v1.0.0-20260123.zip -Force

# ตรวจสอบขนาดไฟล์
Get-ChildItem *.zip | Select-Object Name, @{Name="Size(MB)";Expression={[math]::Round($_.Length/1MB, 2)}}
```

### ขั้นตอนที่ 2: ตั้งชื่อไฟล์

**รูปแบบการตั้งชื่อ:**
- Frontend: `tax-invoice-frontend-v{version}-{date}.zip`
- Backend: `tax-invoice-backend-v{version}-{date}.zip`

**ตัวอย่าง:**
- `tax-invoice-frontend-v1.0.0-20260123.zip`
- `tax-invoice-backend-v1.0.0-20260123.zip`

### ขั้นตอนที่ 3: สร้าง Delivery Package

```powershell
# สร้างโฟลเดอร์สำหรับส่งมอบ
$deliveryFolder = "delivery-package-$(Get-Date -Format 'yyyyMMdd')"
New-Item -ItemType Directory -Path $deliveryFolder -Force

# Copy ZIP files
Copy-Item "delivery\frontend-binary-v*.zip" -Destination $deliveryFolder
Copy-Item "delivery\backend-binary-v*.zip" -Destination $deliveryFolder

# Copy documentation
Copy-Item "docs\BINARY-DELIVERY-GUIDE.md" -Destination "$deliveryFolder\INSTALLATION-GUIDE.md"
Copy-Item "docs\CHANGELOG.md" -Destination $deliveryFolder -ErrorAction SilentlyContinue

# สร้าง README สำหรับ delivery package
$deliveryReadme = @"
# Tax Invoice System - Binary Delivery Package

## Package Contents

- \`tax-invoice-frontend-v*.zip\` - Frontend Binary Package
- \`tax-invoice-backend-v*.zip\` - Backend Binary Package
- \`INSTALLATION-GUIDE.md\` - Installation Instructions

## Quick Start

1. Extract Frontend ZIP
2. Extract Backend ZIP
3. Follow instructions in \`INSTALLATION-GUIDE.md\`

## Version Information

- Version: 1.0.0
- Build Date: $(Get-Date -Format 'yyyy-MM-dd')
- Node.js Required: 18+
- MSSQL Required: 2019+

## Support

For detailed documentation, see \`INSTALLATION-GUIDE.md\`
"@

Set-Content -Path "$deliveryFolder\README.md" -Value $deliveryReadme

Write-Host "Delivery package created: $deliveryFolder" -ForegroundColor Green
```

### ขั้นตอนที่ 4: ตรวจสอบ Final Package

```powershell
# ตรวจสอบโครงสร้าง
Get-ChildItem $deliveryFolder | Select-Object Name, @{Name="Size(MB)";Expression={[math]::Round($_.Length/1MB, 2)}}

# ควรมี:
# - frontend-binary-v*.zip
# - backend-binary-v*.zip
# - README.md
# - INSTALLATION-GUIDE.md
# - CHANGELOG.md (ถ้ามี)
```

---

## คู่มือการติดตั้งสำหรับผู้รับมอบ

### Frontend Installation

**1. Extract Package**
```bash
unzip tax-invoice-frontend-v1.0.0-20260123.zip
cd frontend-binary
```

**2. Deploy to Web Server**

**Option A: Nginx**
```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/frontend-binary/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

**Option B: IIS**
- Copy `dist/` contents to IIS document root
- Add `web.config` for SPA routing (see DEPLOYMENT.md)

**Option C: Node.js Static Server**
```bash
npm install -g serve
serve -s dist -p 8080
```

### Backend Installation

**1. Extract Package**
```bash
unzip tax-invoice-backend-v1.0.0-20260123.zip
cd backend-binary
```

**2. Configure Environment**
```bash
cp .env.example .env
# Edit .env with your configuration
```

**3. Run Migrations**
```bash
npm run migrate
```

**4. Start Server**
```bash
# Development
npm run dev

# Production
npm start

# Or use PM2
npm install -g pm2
pm2 start src/app.js --name tax-invoice-backend
```

**5. Verify Installation**
```bash
curl http://localhost:3001/health
# Should return: {"status":"ok","timestamp":"..."}
```

**6. First-Time Admin Setup**
```bash
# Check if admin exists
curl http://localhost:3001/api/admin/check

# Create first admin (if needed)
curl -X POST http://localhost:3001/api/admin/setup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "securepassword123",
    "fullName": "System Admin"
  }'
```

---

## Troubleshooting

### Frontend Issues

**Problem: Build fails**
- Check Node.js version (18+)
- Clear cache: `npm cache clean --force`
- Delete `node_modules` and reinstall

**Problem: Files not loading**
- Check web server configuration
- Verify SPA routing is configured
- Check browser console for errors

### Backend Issues

**Problem: Database connection fails**
- Verify MSSQL is running
- Check firewall rules (port 1433)
- Verify credentials in `.env`
- Test connection: `sqlcmd -S localhost -U sa -P password`

**Problem: Module not found**
- Run `npm install` again
- Check `package.json` is present
- Verify `node_modules/` exists

**Problem: Port already in use**
- Change `PORT` in `.env`
- Or stop service using the port

---

## สรุป Checklist

### ก่อน Build
- [ ] Code tested and working
- [ ] No hardcoded credentials
- [ ] Documentation updated
- [ ] Version numbers updated

### หลัง Build
- [ ] Frontend binary created
- [ ] Backend binary created
- [ ] Both tested successfully
- [ ] Security checklist passed

### ก่อนส่งมอบ
- [ ] ZIP files created
- [ ] Documentation included
- [ ] Version information correct
- [ ] Delivery package complete

---

**Last Updated:** 2026-01-23  
**Version:** 1.0
