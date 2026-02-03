# Create Production Deployment Package
# ======================================
# สร้างแพ็กเกจ Deploy สำหรับ Production
# - รัน npm ci + npm run build (Frontend, Backend)
# - สร้าง deploy/ folder พร้อม web.config สำหรับ IIS
# - ZIP แยก Frontend และ Backend (ไม่รวม src, node_modules, .git, package.json, vite.config.*, .env)

param(
    [string]$ProgramName = "tax-invoice",
    [string]$Version = "1.0.0",
    [string]$OutputBase = "deploy"
)
# โครงสร้างผลลัพธ์ตามที่ประกาศใน BINARY-DELIVERY-GUIDE และ create-delivery-package.ps1:
#   {OutputBase}/{ProgramName}-v{Version}-{YYYYMMDD}-{HHMMSS}/
#     - *.zip (Frontend, Backend) อยู่ระดับเดียวกับ *.md
#     - INSTALLATION-GUIDE.md, BINARY-PREPARATION-GUIDE-TH.md, QUICK-START.md
#     - INSTALLATION-GUIDE-IIS-MSSQL.md, CHANGELOG.md, mssql-schema.sql
#     - NOTIFY-SETTINGS.md, AUTH-PROVIDER-CONFIG.md, api-spec.yaml
#     - USER-MANUAL.md, TESTING-GUIDE.md, DEPLOYMENT.md
#     - migrations/, README.md, DELIVERY-CHECKLIST.md

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = (Get-Item (Join-Path $ScriptDir "..")).FullName
$BuildDate = Get-Date -Format "yyyyMMdd-HHmmss"
$Timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Production Deployment Package Creator" -ForegroundColor Cyan
Write-Host "Program: $ProgramName | Version: $Version" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# ========== Step 1: Build Frontend ==========
Write-Host "[1/5] Building Frontend (npm ci + npm run build)..." -ForegroundColor Yellow
$FrontendDir = Join-Path $RootDir "frontend"
Set-Location $FrontendDir

$LockFile = Join-Path $FrontendDir "package-lock.json"
if (Test-Path $LockFile) {
    npm ci
    if ($LASTEXITCODE -ne 0) {
        Write-Host "  npm ci failed, trying npm install..." -ForegroundColor Yellow
        npm install
    }
} else {
    npm install
}
if ($LASTEXITCODE -ne 0) { Write-Host "Frontend dependency install failed!" -ForegroundColor Red; exit 1 }

npm run build
if ($LASTEXITCODE -ne 0) { Write-Host "Frontend build failed!" -ForegroundColor Red; Set-Location $RootDir; exit 1 }

Set-Location $RootDir
Write-Host "  Frontend build OK" -ForegroundColor Green
Write-Host ""

# ========== Step 2: Build Backend ==========
Write-Host "[2/5] Building Backend (npm ci + npm run bundle)..." -ForegroundColor Yellow
$BackendDir = Join-Path $RootDir "backend"
Set-Location $BackendDir

if (Test-Path (Join-Path $BackendDir "package-lock.json")) {
    npm ci
    if ($LASTEXITCODE -ne 0) {
        Write-Host "  npm ci failed, trying npm install..." -ForegroundColor Yellow
        npm install
    }
} else {
    npm install
}
if ($LASTEXITCODE -ne 0) { Write-Host "Backend dependency install failed!" -ForegroundColor Red; Set-Location $RootDir; exit 1 }

npm run bundle
if ($LASTEXITCODE -ne 0) { Write-Host "Backend bundle failed!" -ForegroundColor Red; Set-Location $RootDir; exit 1 }

Set-Location $RootDir
Write-Host "  Backend build OK" -ForegroundColor Green
Write-Host ""

# ========== Step 3: Create deploy folder structure ==========
# โครงสร้างตามที่ประกาศ: {OutputBase}/{ProgramName}-v{Version}-{BuildDate}/
Write-Host "[3/5] Creating deploy folder structure..." -ForegroundColor Yellow
$PackageName = "$ProgramName-v$Version-$BuildDate"
$DeployRoot = Join-Path $RootDir $OutputBase
$PackagePath = Join-Path $DeployRoot $PackageName
$DeployFrontend = Join-Path $PackagePath "_build\frontend"
$DeployBackend = Join-Path $PackagePath "_build\backend"

if (-not (Test-Path $DeployRoot)) { New-Item -ItemType Directory -Path $DeployRoot -Force | Out-Null }
if (Test-Path $PackagePath) { Remove-Item $PackagePath -Recurse -Force }
New-Item -ItemType Directory -Path $DeployFrontend -Force | Out-Null
New-Item -ItemType Directory -Path $DeployBackend -Force | Out-Null

# ----- Frontend: dist contents + web.config only (NO src, node_modules, package.json, vite.config, .env) -----
$FrontendDist = Join-Path $FrontendDir "dist"
if (Test-Path $FrontendDist) {
    Copy-Item -Path "$FrontendDist\*" -Destination $DeployFrontend -Recurse -Force
}
# Ensure web.config exists (IIS SPA rewrite)
$WebConfigPath = Join-Path $DeployFrontend "web.config"
if (-not (Test-Path $WebConfigPath)) {
    $WebConfigContent = @"
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="Static files" stopProcessing="true">
          <match url="^(.+)$" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" />
          </conditions>
          <action type="None" />
        </rule>
        <rule name="SPA fallback" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>
      </rules>
    </rewrite>
    <defaultDocument>
      <files>
        <clear />
        <add value="index.html" />
      </files>
    </defaultDocument>
  </system.webServer>
</configuration>
"@
    Set-Content -Path $WebConfigPath -Value $WebConfigContent -Encoding UTF8
}
# Copy deploy docs for frontend
Copy-Item -Path (Join-Path $RootDir "docs\DEPLOYMENT.md") -Destination (Join-Path $DeployFrontend "DEPLOYMENT.md") -Force -ErrorAction SilentlyContinue

Write-Host "  Frontend deploy folder: $DeployFrontend" -ForegroundColor Gray

# ----- Backend: dist, migrations, scripts, package.json, package-lock.json, .env.example (NO src, node_modules, .env) -----
Copy-Item -Path (Join-Path $BackendDir "dist") -Destination (Join-Path $DeployBackend "dist") -Recurse -Force
$MigrationsOut = Join-Path $DeployBackend "migrations"
New-Item -ItemType Directory -Path $MigrationsOut -Force | Out-Null
Get-ChildItem -Path (Join-Path $BackendDir "src\migrations") -Filter "*.sql" | ForEach-Object {
    Copy-Item $_.FullName -Destination (Join-Path $MigrationsOut $_.Name) -Force
}
$ScriptsOut = Join-Path $DeployBackend "scripts"
New-Item -ItemType Directory -Path $ScriptsOut -Force | Out-Null
if (Test-Path (Join-Path $BackendDir "scripts\run-migrate.js")) {
    Copy-Item (Join-Path $BackendDir "scripts\run-migrate.js") -Destination (Join-Path $ScriptsOut "run-migrate.js") -Force
}
Copy-Item -Path (Join-Path $BackendDir "package.json") -Destination (Join-Path $DeployBackend "package.json") -Force
if (Test-Path (Join-Path $BackendDir "package-lock.json")) {
    Copy-Item -Path (Join-Path $BackendDir "package-lock.json") -Destination (Join-Path $DeployBackend "package-lock.json") -Force
}
Copy-Item -Path (Join-Path $BackendDir ".env.example") -Destination (Join-Path $DeployBackend ".env.example") -Force

# Fix package.json for runtime (use dist)
$PkgPath = Join-Path $DeployBackend "package.json"
$Pkg = Get-Content $PkgPath -Raw
$Pkg = $Pkg -replace '"main":\s*"src/app.js"', '"main": "dist/app.js"'
$Pkg = $Pkg -replace '"start":\s*"node src/app.js"', '"start": "node dist/app.js"'
$Pkg = $Pkg -replace '"migrate":\s*"node src/migrations/run.js"', '"migrate": "node scripts/run-migrate.js"'
Set-Content -Path $PkgPath -Value $Pkg

# Copy deploy docs for backend
Copy-Item -Path (Join-Path $RootDir "docs\DEPLOYMENT.md") -Destination (Join-Path $DeployBackend "DEPLOYMENT.md") -Force -ErrorAction SilentlyContinue

Write-Host "  Backend deploy folder: $DeployBackend" -ForegroundColor Gray
Write-Host ""

# ========== Step 4: Copy documentation to package root (ตามที่ประกาศ) ==========
Write-Host "[4/5] Copying documentation..." -ForegroundColor Yellow
$DocsSource = Join-Path $RootDir "docs"

# เอกสารตาม BINARY-DELIVERY-GUIDE และ create-delivery-package.ps1
$DocMappings = @{
    "INSTALLATION-GUIDE.md" = "BINARY-DELIVERY-GUIDE.md"   # ตาม create-delivery: copy BINARY-DELIVERY-GUIDE เป็น INSTALLATION-GUIDE
    "INSTALLATION-GUIDE-IIS-MSSQL.md" = "INSTALLATION-GUIDE-IIS-MSSQL.md"
    "BINARY-PREPARATION-GUIDE-TH.md" = "BINARY-PREPARATION-GUIDE-TH.md"
    "QUICK-START.md" = "BINARY-PREPARATION-QUICK-START.md"  # ตาม create-delivery: QUICK-START มาจาก BINARY-PREPARATION-QUICK-START
    "CHANGELOG.md" = "CHANGELOG.md"
    "mssql-schema.sql" = "mssql-schema.sql"
    "NOTIFY-SETTINGS.md" = "NOTIFY-SETTINGS.md"
    "AUTH-PROVIDER-CONFIG.md" = "AUTH-PROVIDER-CONFIG.md"
    "api-spec.yaml" = "api-spec.yaml"
    "USER-MANUAL.md" = "USER-MANUAL.md"
    "TESTING-GUIDE.md" = "TESTING-GUIDE.md"
    "DEPLOYMENT.md" = "DEPLOYMENT.md"
    "LOCAL-TESTING-GUIDE.md" = "LOCAL-TESTING-GUIDE.md"
}
foreach ($dest in $DocMappings.Keys) {
    $srcFile = $DocMappings[$dest]
    $src = Join-Path $DocsSource $srcFile
    if (Test-Path $src) {
        Copy-Item $src -Destination (Join-Path $PackagePath $dest) -Force
    }
}

# migrations/ folder
$DeployMigrations = Join-Path $PackagePath "migrations"
New-Item -ItemType Directory -Path $DeployMigrations -Force | Out-Null
Get-ChildItem -Path (Join-Path $BackendDir "src\migrations") -Filter "*.sql" | ForEach-Object {
    Copy-Item $_.FullName -Destination (Join-Path $DeployMigrations $_.Name) -Force
}
Write-Host "  Documentation copied to $PackagePath" -ForegroundColor Green
Write-Host ""

# ========== Step 5: Create ZIP files ที่ package root (ตามที่ประกาศ - ZIP อยู่ระดับเดียวกับ *.md) ==========
Write-Host "[5/5] Creating ZIP files..." -ForegroundColor Yellow

# Frontend ZIP - อยู่ที่ PackagePath root (ระดับเดียวกับ docs)
$FrontendZipName = "$ProgramName-frontend-v$Version-$BuildDate.zip"
$FrontendZipPath = Join-Path $PackagePath $FrontendZipName
Compress-Archive -Path "$DeployFrontend\*" -DestinationPath $FrontendZipPath -Force
$FrontendZipSize = [math]::Round((Get-Item $FrontendZipPath).Length / 1MB, 2)
Write-Host "  Frontend ZIP: $FrontendZipName ($FrontendZipSize MB)" -ForegroundColor Green

# Backend ZIP - อยู่ที่ PackagePath root
$BackendZipName = "$ProgramName-backend-v$Version-$BuildDate.zip"
$BackendZipPath = Join-Path $PackagePath $BackendZipName
Compress-Archive -Path "$DeployBackend\*" -DestinationPath $BackendZipPath -Force
$BackendZipSize = [math]::Round((Get-Item $BackendZipPath).Length / 1MB, 2)
Write-Host "  Backend ZIP: $BackendZipName ($BackendZipSize MB)" -ForegroundColor Green

# ลบโฟลเดอร์ _build ชั่วคราว
Remove-Item (Join-Path $PackagePath "_build") -Recurse -Force -ErrorAction SilentlyContinue

# ========== Create README.md และ DELIVERY-CHECKLIST.md (ตามที่ประกาศ) ==========
$ReadmeContent = @"
# $ProgramName - Binary Delivery Package

## 📦 Package Information

- **Version:** $Version
- **Build Date:** $BuildDate ($Timestamp)
- **Node.js Required:** 18+
- **MSSQL Required:** 2019+

## 📁 Package Contents

### Binary Packages (ZIP files — อยู่ระดับเดียวกันกับเอกสารนี้)

1. **\`$FrontendZipName\`** ($FrontendZipSize MB)
   - Frontend static files + web.config (IIS SPA rewrite)
   - ไม่รวม src, node_modules, package.json, vite.config

2. **\`$BackendZipName\`** ($BackendZipSize MB)
   - Backend: dist, migrations, scripts, package.json
   - ไม่รวม src, node_modules — รัน \`npm ci\` หลังแตกไฟล์

### Documentation

| ไฟล์ | รายละเอียด |
|------|-------------|
| **INSTALLATION-GUIDE.md** | คู่มือการติดตั้งแบบเต็ม |
| **BINARY-PREPARATION-GUIDE-TH.md** | คู่มือเตรียม Binary (ภาษาไทย) |
| **QUICK-START.md** | คู่มือด่วน |
| **INSTALLATION-GUIDE-IIS-MSSQL.md** | ติดตั้งบน IIS + MSSQL |
| **USER-MANUAL.md** | คู่มือผู้ใช้งาน |
| **TESTING-GUIDE.md** | คู่มือทดสอบระบบ |
| **DEPLOYMENT.md** | คู่มือ Deploy |
| **mssql-schema.sql** | DDL |
| **api-spec.yaml** | OpenAPI |
| **migrations/** | SQL migrations 001–009 |
| **DELIVERY-CHECKLIST.md** | Checklist ก่อนส่งมอบ |

## 🚀 Quick Deploy

### Frontend (IIS)
1. แตก \`$FrontendZipName\` ไปยัง document root
2. web.config พร้อม SPA rewrite ไป index.html

### Backend
1. แตก \`$BackendZipName\` ไปยัง Server
2. \`copy .env.example .env\` แล้วแก้ค่า
3. \`npm ci\` → \`npm run migrate\` → \`npm start\`

---

**Package Created:** $Timestamp
"@
Set-Content -Path (Join-Path $PackagePath "README.md") -Value $ReadmeContent -Encoding UTF8

$ChecklistContent = @"
# Delivery Checklist

## Package Contents (ตามที่ประกาศ)

- [ ] $FrontendZipName
- [ ] $BackendZipName
- [ ] INSTALLATION-GUIDE.md
- [ ] BINARY-PREPARATION-GUIDE-TH.md
- [ ] QUICK-START.md
- [ ] INSTALLATION-GUIDE-IIS-MSSQL.md
- [ ] USER-MANUAL.md
- [ ] TESTING-GUIDE.md
- [ ] DEPLOYMENT.md
- [ ] CHANGELOG.md
- [ ] mssql-schema.sql
- [ ] NOTIFY-SETTINGS.md
- [ ] AUTH-PROVIDER-CONFIG.md
- [ ] api-spec.yaml
- [ ] migrations/ (001–009)
- [ ] README.md
- [ ] DELIVERY-CHECKLIST.md (ไฟล์นี้)

## Exclusion Rules (ไม่รวมใน ZIP)

- [ ] ไม่มี src, node_modules, .git, .env
- [ ] Frontend ZIP: ไม่มี package.json, vite.config
- [ ] Backend ZIP: ไม่มี node_modules (ผู้รับรัน npm ci)

---

**Version:** $Version | **Build Date:** $BuildDate
"@
Set-Content -Path (Join-Path $PackagePath "DELIVERY-CHECKLIST.md") -Value $ChecklistContent -Encoding UTF8

# ========== Summary ==========
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Production Deployment Package Ready!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Location: $PackagePath" -ForegroundColor Cyan
Write-Host ""
Write-Host "Structure (ตามที่ประกาศ):" -ForegroundColor Yellow
Write-Host "  $PackageName/" -ForegroundColor White
Write-Host "    $FrontendZipName" -ForegroundColor Gray
Write-Host "    $BackendZipName" -ForegroundColor Gray
Write-Host "    INSTALLATION-GUIDE.md, BINARY-PREPARATION-GUIDE-TH.md, QUICK-START.md" -ForegroundColor Gray
Write-Host "    INSTALLATION-GUIDE-IIS-MSSQL.md, USER-MANUAL.md, TESTING-GUIDE.md" -ForegroundColor Gray
Write-Host "    DEPLOYMENT.md, CHANGELOG.md, mssql-schema.sql, api-spec.yaml" -ForegroundColor Gray
Write-Host "    NOTIFY-SETTINGS.md, AUTH-PROVIDER-CONFIG.md" -ForegroundColor Gray
Write-Host "    migrations/, README.md, DELIVERY-CHECKLIST.md" -ForegroundColor Gray
Write-Host ""
Write-Host "Next: Extract ZIPs to target servers. Backend: run npm ci after extract." -ForegroundColor Yellow
Write-Host ""
