# Build Backend Binary Package Script (No Source - for Tester)
# =============================================================
# สร้าง backend package สำหรับส่งมอบ Tester — ไม่รวม source code
# Output: dist/app.js, migrations/*.sql, scripts/run-migrate.js, node_modules, package.json, .env.example, docs

param(
    [string]$OutputDir = "delivery/backend-binary",
    [switch]$IncludeSource = $false
)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Building Backend Binary Package (No Source)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = (Get-Item (Join-Path $ScriptDir "..")).FullName
$BackendDir = Join-Path $RootDir "backend"
Set-Location $BackendDir

# 1. Install all deps (including dev for bundle)
Write-Host "Installing dependencies... (may take 2-8 min if network slow or Antivirus scanning)" -ForegroundColor Yellow
$InstallStart = Get-Date
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "Dependency installation failed!" -ForegroundColor Red
    Set-Location $RootDir
    exit 1
}
$InstallElapsed = [math]::Round(((Get-Date) - $InstallStart).TotalMinutes, 1)
Write-Host "  npm install done in $InstallElapsed minutes" -ForegroundColor Gray

# 2. Bundle backend (no source)
if (-not $IncludeSource) {
    Write-Host "Bundling backend (dist/app.js)... (usually under 1 min)" -ForegroundColor Yellow
    $BundleStart = Get-Date
    npm run bundle
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Bundle failed!" -ForegroundColor Red
        Set-Location $RootDir
        exit 1
    }
    $BundleElapsed = [math]::Round(((Get-Date) - $BundleStart).TotalSeconds, 0)
    Write-Host "  bundle done in $BundleElapsed seconds" -ForegroundColor Gray
}

# 3. Create output directory
Set-Location $RootDir
$OutputPath = Join-Path $RootDir $OutputDir
if (Test-Path $OutputPath) {
    Remove-Item $OutputPath -Recurse -Force
}
New-Item -ItemType Directory -Path $OutputPath -Force | Out-Null

if ($IncludeSource) {
    # Legacy: copy src + node_modules (includes source)
    Write-Host "Copying source files..." -ForegroundColor Yellow
    Copy-Item -Path "$BackendDir/src" -Destination "$OutputPath/src" -Recurse -Force
} else {
    # No source: copy dist, migrations, scripts only
    Write-Host "Copying dist and runtime files..." -ForegroundColor Yellow
    Copy-Item -Path "$BackendDir/dist" -Destination "$OutputPath/dist" -Recurse -Force
    $MigrationsOut = Join-Path $OutputPath "migrations"
    New-Item -ItemType Directory -Path $MigrationsOut -Force | Out-Null
    Get-ChildItem -Path "$BackendDir/src/migrations" -Filter "*.sql" | ForEach-Object {
        Copy-Item $_.FullName -Destination (Join-Path $MigrationsOut $_.Name) -Force
    }
    $ScriptsOut = Join-Path $OutputPath "scripts"
    New-Item -ItemType Directory -Path $ScriptsOut -Force | Out-Null
    Copy-Item -Path "$BackendDir/scripts/run-migrate.js" -Destination "$ScriptsOut/run-migrate.js" -Force
}

# 5. Copy package files
Write-Host "Copying package files..." -ForegroundColor Yellow
Copy-Item -Path "$BackendDir/package.json" -Destination "$OutputPath/package.json" -Force
Copy-Item -Path "$BackendDir/.env.example" -Destination "$OutputPath/.env.example" -Force

# 6. Fix package.json for delivery (no source)
if (-not $IncludeSource) {
    $PkgPath = Join-Path $OutputPath "package.json"
    $Pkg = Get-Content $PkgPath -Raw
    $Pkg = $Pkg -replace '"main":\s*"src/app.js"', '"main": "dist/app.js"'
    $Pkg = $Pkg -replace '"start":\s*"node src/app.js"', '"start": "node dist/app.js"'
    $Pkg = $Pkg -replace '"migrate":\s*"node src/migrations/run.js"', '"migrate": "node scripts/run-migrate.js"'
    $Pkg = $Pkg -replace '"dev":\s*"nodemon src/app.js"', '"dev": "node dist/app.js"'
    Set-Content -Path $PkgPath -Value $Pkg
}

# 7. Copy package-lock.json (สำหรับ npm ci หลังแตก ZIP — ไม่รวม node_modules ตามคำสั่ง)
Write-Host "Copying package-lock.json..." -ForegroundColor Yellow
if (Test-Path "$BackendDir/package-lock.json") {
    Copy-Item -Path "$BackendDir/package-lock.json" -Destination "$OutputPath/package-lock.json" -Force
}
# ไม่ติดตั้ง node_modules — Tester รัน npm ci หลังแตก ZIP
Write-Host "  (node_modules not included - recipient runs npm ci after extract)" -ForegroundColor Gray

# 8. README and DEPLOYMENT for delivery
if (-not $IncludeSource) {
    $ReadmeContent = @"
# Backend Runtime Package (No Source)

## 📦 Package Contents

- \`dist/app.js\` - Bundled application (no source code)
- \`migrations/\` - SQL migration files (001-009)
- \`scripts/run-migrate.js\` - Migration runner
- \`package.json\`, \`package-lock.json\`, \`.env.example\`, \`README.md\`, \`DEPLOYMENT.md\`
- **No node_modules** - run \`npm ci\` after extract

## 🚀 Quick Start

1. Copy \`.env.example\` to \`.env\` and set DB_*, JWT_SECRET, etc.
2. Run \`npm ci\` (install dependencies)
3. Run migrations: \`npm run migrate\`
4. Start server: \`npm start\`

## 📋 Build Information

- Build Date: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
- Node Version: $(node --version)
- NPM Version: $(npm --version)
"@
    Set-Content -Path "$OutputPath/README.md" -Value $ReadmeContent

    $DeployGuide = @"
# Backend Deployment Guide (Runtime - No Source)

## Prerequisites

- Node.js 18+
- MSSQL Server 2019+

## Steps

### 1. Extract Package

Extract to server (e.g. \`C:\TaxInvoice\backend\` or \`/opt/tax-invoice-backend\`).

### 2. Install Dependencies

\`\`\`bash
npm ci
\`\`\`

### 3. Configure Environment

\`\`\`bash
cp .env.example .env
# Edit .env: DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET, PORT
\`\`\`

### 4. Run Migrations

\`\`\`bash
npm run migrate
\`\`\`

### 5. Start Server

\`\`\`bash
npm start
\`\`\`

### 6. First-Time Admin

\`\`\`bash
curl -X POST http://localhost:3001/api/admin/setup -H "Content-Type: application/json" -d "{\"email\":\"admin@example.com\",\"password\":\"YourPassword\",\"fullName\":\"Admin\"}"
\`\`\`

## Verify

\`\`\`bash
curl http://localhost:3001/health
\`\`\`

## Note

- This package does **not** include source code. Daily-notify job is not included; use full backend source if needed.
"@
    Set-Content -Path "$OutputPath/DEPLOYMENT.md" -Value $DeployGuide
} else {
    Copy-Item -Path "$BackendDir/README.md" -Destination "$OutputPath/README.md" -Force -ErrorAction SilentlyContinue
    # Use existing DEPLOYMENT content or minimal
    $DeployLegacy = @"
# Backend Deployment Guide (Source Included)

Extract, set .env, run \`npm run migrate\`, then \`npm start\`.
"@
    Set-Content -Path "$OutputPath/DEPLOYMENT.md" -Value $DeployLegacy
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Backend Binary Package Created (No Source)" -ForegroundColor Green
Write-Host "Location: $OutputPath" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

Set-Location $RootDir
