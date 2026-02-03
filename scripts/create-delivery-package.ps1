# Create Complete Delivery Package Script
# ==========================================
# สร้าง delivery package ที่สมบูรณ์พร้อม ZIP files และเอกสาร
# Output: delivery-package/{ProgramName}-v{Version}-{YYYYMMDD}-{HHMMSS}/
#   - *.md (readme, docs)
#   - {ProgramName}-backend-v{Version}-{YYYYMMDD}-{HHMMSS}.zip
#   - {ProgramName}-frontend-v{Version}-{YYYYMMDD}-{HHMMSS}.zip
#
# ถ้ารันนานเกิน 1 ชั่วโมง: มักติดที่ npm ci / npm install
# - ปิด Antivirus ชั่วคราว หรือยกเว้นโฟลเดอร์โปรเจกต์
# - ตรวจสอบเน็ตเวิร์ก (npm registry)
# - ถ้า delivery/ มีอยู่แล้ว: ใช้ -SkipBuild เพื่อข้าม build แล้วสร้าง ZIP อย่างเดียว

param(
    [string]$ProgramName = "tax-invoice",
    [string]$Version = "1.0.0",
    [string]$OutputDir = "delivery-package",
    [switch]$SkipBuild = $false
)

$ScriptStart = Get-Date
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Creating Complete Delivery Package" -ForegroundColor Cyan
Write-Host "Program: $ProgramName | Version: $Version" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$BuildDate = Get-Date -Format "yyyyMMdd-HHmmss"
$Timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
$ScriptParent = Join-Path $PSScriptRoot ".."
$RootDir = (Get-Item $ScriptParent).FullName

# Step 1: Build binaries (or skip if -SkipBuild and delivery/ exists)
if (-not $SkipBuild) {
    Write-Host "Step 1: Building binaries... (may take 5-15 min: npm ci, npm run build)" -ForegroundColor Yellow
    $Step1Start = Get-Date
    & "$PSScriptRoot\build-all-binaries.ps1"
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Binary build failed!" -ForegroundColor Red
        exit 1
    }
    $Elapsed = [math]::Round(((Get-Date) - $Step1Start).TotalMinutes, 1)
    Write-Host "  Step 1 completed in $Elapsed minutes" -ForegroundColor Gray
} else {
    $FrontendBin = Join-Path $RootDir "delivery\frontend-binary"
    $BackendBin = Join-Path $RootDir "delivery\backend-binary"
    if (-not (Test-Path $FrontendBin) -or -not (Test-Path $BackendBin)) {
        Write-Host "Error: -SkipBuild used but delivery/frontend-binary or delivery/backend-binary not found." -ForegroundColor Red
        Write-Host "Run without -SkipBuild first to build binaries." -ForegroundColor Yellow
        exit 1
    }
    Write-Host "Step 1: Skipped (using existing delivery/)" -ForegroundColor Yellow
}

Write-Host ""

# Step 2: Create delivery-package root and subfolder {ProgramName}-v{Version}-{YYYYMMDD}-{HHMMSS}
Write-Host "Step 2: Creating delivery package directory..." -ForegroundColor Yellow
$DeliveryRoot = Join-Path $RootDir $OutputDir
$PackageName = "$ProgramName-v$Version-$BuildDate"
$PackagePath = Join-Path $DeliveryRoot $PackageName

if (-not (Test-Path $DeliveryRoot)) {
    New-Item -ItemType Directory -Path $DeliveryRoot -Force | Out-Null
}
if (Test-Path $PackagePath) {
    Remove-Item $PackagePath -Recurse -Force
}
New-Item -ItemType Directory -Path $PackagePath -Force | Out-Null

# Step 3: Create ZIP files inside package subfolder
Write-Host "Step 3: Creating ZIP files..." -ForegroundColor Yellow
$Step3Start = Get-Date

$FrontendZipName = "$ProgramName-frontend-v$Version-$BuildDate.zip"
$FrontendZipPath = Join-Path $PackagePath $FrontendZipName
$FrontendSource = Join-Path $RootDir "delivery\frontend-binary"
Compress-Archive -Path "$FrontendSource\*" -DestinationPath $FrontendZipPath -Force
$FrontendZipSize = [math]::Round((Get-Item $FrontendZipPath).Length / 1MB, 2)
Write-Host "  Created: $FrontendZipName ($FrontendZipSize MB)" -ForegroundColor Green

$BackendZipName = "$ProgramName-backend-v$Version-$BuildDate.zip"
$BackendZipPath = Join-Path $PackagePath $BackendZipName
$BackendSource = Join-Path $RootDir "delivery\backend-binary"
Compress-Archive -Path "$BackendSource\*" -DestinationPath $BackendZipPath -Force
$BackendZipSize = [math]::Round((Get-Item $BackendZipPath).Length / 1MB, 2)
Write-Host "  Created: $BackendZipName ($BackendZipSize MB)" -ForegroundColor Green
$Elapsed3 = [math]::Round(((Get-Date) - $Step3Start).TotalSeconds, 0)
Write-Host "  ZIP creation completed in $Elapsed3 seconds" -ForegroundColor Gray

# Step 4: Copy documentation into package subfolder
Write-Host "Step 4: Copying documentation..." -ForegroundColor Yellow
$DocsPath = Join-Path $RootDir "docs"

$BinaryDeliveryGuide = Join-Path $DocsPath "BINARY-DELIVERY-GUIDE.md"
$InstallIisMssql = Join-Path $DocsPath "INSTALLATION-GUIDE-IIS-MSSQL.md"
$PrepGuideTh = Join-Path $DocsPath "BINARY-PREPARATION-GUIDE-TH.md"
$QuickStart = Join-Path $DocsPath "BINARY-PREPARATION-QUICK-START.md"

if (Test-Path $BinaryDeliveryGuide) {
    Copy-Item $BinaryDeliveryGuide -Destination (Join-Path $PackagePath "INSTALLATION-GUIDE.md") -Force
}
if (Test-Path $InstallIisMssql) {
    Copy-Item $InstallIisMssql -Destination (Join-Path $PackagePath "INSTALLATION-GUIDE-IIS-MSSQL.md") -Force
}
if (Test-Path $PrepGuideTh) {
    Copy-Item $PrepGuideTh -Destination (Join-Path $PackagePath "BINARY-PREPARATION-GUIDE-TH.md") -Force
}
if (Test-Path $QuickStart) {
    Copy-Item $QuickStart -Destination (Join-Path $PackagePath "QUICK-START.md") -Force
}

$Changelog = Join-Path $DocsPath "CHANGELOG.md"
$MssqlSchema = Join-Path $DocsPath "mssql-schema.sql"
$NotifySettings = Join-Path $DocsPath "NOTIFY-SETTINGS.md"
$AuthProviderConfig = Join-Path $DocsPath "AUTH-PROVIDER-CONFIG.md"
$ApiSpec = Join-Path $DocsPath "api-spec.yaml"

if (Test-Path $Changelog) {
    Copy-Item $Changelog -Destination $PackagePath -Force
}
if (Test-Path $MssqlSchema) {
    Copy-Item $MssqlSchema -Destination $PackagePath -Force
}
if (Test-Path $NotifySettings) {
    Copy-Item $NotifySettings -Destination $PackagePath -Force
}
if (Test-Path $AuthProviderConfig) {
    Copy-Item $AuthProviderConfig -Destination $PackagePath -Force
}
if (Test-Path $ApiSpec) {
    Copy-Item $ApiSpec -Destination $PackagePath -Force
}

$UserManual = Join-Path $DocsPath "USER-MANUAL.md"
$TestingGuide = Join-Path $DocsPath "TESTING-GUIDE.md"
if (Test-Path $UserManual) {
    Copy-Item $UserManual -Destination $PackagePath -Force
}
if (Test-Path $TestingGuide) {
    Copy-Item $TestingGuide -Destination $PackagePath -Force
}

# Copy all migrations (001-009) for reference / manual run
$BackendMigrations = Join-Path $RootDir "backend\src\migrations"
$MigrationsDir = Join-Path $PackagePath "migrations"
if (-not (Test-Path $MigrationsDir)) {
    New-Item -ItemType Directory -Path $MigrationsDir -Force | Out-Null
}
if (Test-Path $BackendMigrations) {
    Get-ChildItem -Path $BackendMigrations -Filter "*.sql" | ForEach-Object {
        Copy-Item $_.FullName -Destination (Join-Path $MigrationsDir $_.Name) -Force
    }
}

# Step 5: Create delivery README
Write-Host "Step 5: Creating delivery README..." -ForegroundColor Yellow
$DeliveryReadme = @"
# $ProgramName - Binary Delivery Package

## 📦 Package Information

- **Version:** $Version
- **Build Date:** $BuildDate ($Timestamp)
- **Node.js Required:** 18+
- **MSSQL Required:** 2019+

## 📁 Package Contents

### Binary Packages

1. **\`$FrontendZipName\`** ($FrontendZipSize MB)
   - Frontend static files (ready for deployment)
   - Contains: Built React application, documentation

2. **\`$BackendZipName\`** ($BackendZipSize MB)
   - Backend runtime (no source code): dist/app.js, migrations, scripts, package.json
   - No node_modules - recipient runs npm ci after extract

### Documentation

- **\`INSTALLATION-GUIDE.md\`** - Complete installation guide (English)
- **\`BINARY-PREPARATION-GUIDE-TH.md\`** - Preparation guide (Thai)
- **\`QUICK-START.md\`** - Quick start guide
- **\`CHANGELOG.md\`** - Version changelog (if available)
- **\`mssql-schema.sql\`** - Database schema (if available)
- **\`NOTIFY-SETTINGS.md\`** - Notification settings guide
- **\`AUTH-PROVIDER-CONFIG.md\`** - Authentication provider configuration
- **\`api-spec.yaml\`** - OpenAPI specification
- **\`migrations/\`** - SQL migrations 001-009 (for reference; backend ZIP includes migrations)
- **\`USER-MANUAL.md\`** - User manual
- **\`TESTING-GUIDE.md\`** - Testing guide

## 🚀 Quick Start

### 1. Extract Packages

\`\`\`bash
# Extract Frontend
unzip $FrontendZipName
cd frontend-binary

# Extract Backend
unzip $BackendZipName
cd backend-binary
\`\`\`

### 2. Install Frontend

See \`frontend-binary/DEPLOYMENT.md\` for detailed instructions.

**Quick steps:**
- Copy \`dist/\` contents to web server
- Configure SPA routing
- Set environment variables (if needed)

### 3. Install Backend

See \`backend-binary/DEPLOYMENT.md\` for detailed instructions.

**Quick steps:**
1. Configure \`.env\` from \`.env.example\`
   - Set database connection (DB_HOST, DB_USER, DB_PASSWORD, DB_NAME)
   - Set JWT_SECRET
   - Configure SMTP (if using email notifications)
   - Set SYSTEM_OWNER_LINE_NOTIFY_TOKEN and SYSTEM_OWNER_EMAIL (optional)
2. Run \`npm ci\` (install dependencies)
3. Run migrations: \`npm run migrate\`
4. Create uploads directory: \`mkdir uploads\documents\invoice uploads\documents\tourist\`
5. Start server: \`npm start\`
6. Setup admin: \`POST /api/admin/setup\`
6. Configure cron job for daily notifications (see NOTIFY-SETTINGS.md)

## 📋 System Requirements

### Frontend
- Web server (Nginx, IIS, Apache) or
- Node.js static server

### Backend
- Node.js 18+
- MSSQL Server 2019+
- Windows/Linux server
- Disk space for document uploads (recommended: 1GB+)

## 🔐 Security Notes

- **Never commit \`.env\` files** with real credentials
- Use \`.env.example\` as template only
- Change default passwords immediately
- Use strong JWT_SECRET in production

## 📞 Support

For detailed documentation:
- See \`INSTALLATION-GUIDE.md\` for complete guide
- See \`QUICK-START.md\` for quick reference
- See \`BINARY-PREPARATION-GUIDE-TH.md\` for Thai guide

## ✅ Verification

After installation, verify:

1. **Frontend:** Open in browser, check console for errors
2. **Backend:** \`curl http://localhost:3001/health\`
3. **Database:** Run migrations successfully
4. **Admin:** Create first admin account

---

**Package Created:** $Timestamp
**Build System:** PowerShell Script
"@

Set-Content -Path (Join-Path $PackagePath "README.md") -Value $DeliveryReadme

# Step 6: Create delivery checklist
Write-Host "Step 6: Creating delivery checklist..." -ForegroundColor Yellow
$Checklist = @"
# Delivery Checklist

## Pre-Delivery Verification

### Frontend Binary
- [ ] Build successful (\`dist/\` contains files)
- [ ] No source code (\`src/\`) included
- [ ] No \`node_modules/\`, no \`package.json\` included
- [ ] web.config present (IIS SPA rewrite)
- [ ] Documentation present (README.md, DEPLOYMENT.md)
- [ ] Tested in browser/local server
- [ ] Size reasonable (< 50 MB uncompressed)

### Backend Binary (No Source - for Tester)
- [ ] No source code (\`src/\` not included)
- [ ] No \`node_modules/\` (recipient runs npm ci after extract)
- [ ] Bundled app present (\`dist/app.js\`)
- [ ] Migrations present (\`migrations/*.sql\`)
- [ ] Migration runner present (\`scripts/run-migrate.js\`)
- [ ] package.json, package-lock.json present
- [ ] No \`.env\` with real credentials (only \`.env.example\`)
- [ ] Documentation present (README.md, DEPLOYMENT.md)
- [ ] Tested: npm ci, migrations, server starts
- [ ] Size reasonable (< 50 MB uncompressed without node_modules)

### Security
- [ ] No credentials hardcoded
- [ ] No \`.env\` files with real values
- [ ] No \`.git/\` directory
- [ ] No log files (\`*.log\`)
- [ ] No temporary files (\`*.tmp\`, \`*.bak\`)

### Documentation
- [ ] README.md present and accurate
- [ ] DEPLOYMENT.md present in both packages
- [ ] Installation guide included
- [ ] Version information correct
- [ ] Build date correct

### ZIP Files
- [ ] Frontend ZIP created: \`$FrontendZipName\`
- [ ] Backend ZIP created: \`$BackendZipName\`
- [ ] ZIP files extract successfully
- [ ] File sizes reasonable

## Delivery Package Contents

- [ ] Frontend ZIP file
- [ ] Backend ZIP file
- [ ] USER-MANUAL.md
- [ ] TESTING-GUIDE.md
- [ ] INSTALLATION-GUIDE.md
- [ ] INSTALLATION-GUIDE-IIS-MSSQL.md
- [ ] QUICK-START.md
- [ ] BINARY-PREPARATION-GUIDE-TH.md
- [ ] README.md (this package)
- [ ] DELIVERY-CHECKLIST.md (this file)
- [ ] CHANGELOG.md (if available)
- [ ] mssql-schema.sql (if available)
- [ ] NOTIFY-SETTINGS.md
- [ ] AUTH-PROVIDER-CONFIG.md
- [ ] api-spec.yaml
- [ ] migrations/ (001-009)

## Final Steps

- [ ] All files verified
- [ ] Documentation reviewed
- [ ] Package tested by recipient (if possible)
- [ ] Delivery method confirmed
- [ ] Version number confirmed: **$Version**
- [ ] Build date confirmed: **$BuildDate**

---

**Checked by:** _________________  
**Date:** _________________  
**Notes:** _________________
"@

Set-Content -Path (Join-Path $PackagePath "DELIVERY-CHECKLIST.md") -Value $Checklist

# Summary
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Delivery Package Created Successfully!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Location: $PackagePath" -ForegroundColor Cyan
Write-Host ""
Write-Host "Files:" -ForegroundColor Yellow
Get-ChildItem $PackagePath | Select-Object Name, @{Name="Size(MB)";Expression={if($_.PSIsContainer){"-"}else{[math]::Round($_.Length/1MB, 2)}}} | Format-Table -AutoSize
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "1. Review DELIVERY-CHECKLIST.md" -ForegroundColor White
Write-Host "2. Verify all files are present" -ForegroundColor White
Write-Host "3. Test ZIP extraction" -ForegroundColor White
Write-Host "4. Deliver package to recipient" -ForegroundColor White
$TotalElapsed = [math]::Round(((Get-Date) - $ScriptStart).TotalMinutes, 1)
Write-Host ""
Write-Host "Total time: $TotalElapsed minutes" -ForegroundColor Gray
Write-Host ""
