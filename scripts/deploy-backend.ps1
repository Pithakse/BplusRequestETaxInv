# Deploy Backend (Express + MSSQL) Script
# =======================================
# คัดลอก Backend ไปยังตำแหน่งติดตั้ง รัน npm install (ถ้าต้องการ) รัน migration (ถ้าต้องการ)
# รองรับทั้งชุดมี source (src/) และชุด no-source (dist/, migrations/, scripts/) — รัน npm start

param(
    [Parameter(Mandatory=$false)]
    [string]$TargetPath = "C:\TaxInvoice\backend",
    [Parameter(Mandatory=$false)]
    [string]$SourcePath = "",
    [switch]$SkipNpmInstall = $false,
    [switch]$RunMigrate = $true,
    [switch]$StartAfter = $false
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $ScriptDir

if ([string]::IsNullOrWhiteSpace($SourcePath)) {
    $DeliveryBackend = Join-Path $RootDir "delivery\backend-binary"
    $RepoBackend = Join-Path $RootDir "backend"
    if (Test-Path $DeliveryBackend) {
        $SourcePath = $DeliveryBackend
    } else {
        $SourcePath = $RepoBackend
    }
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Deploy Backend (Express + MSSQL)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Source: $SourcePath" -ForegroundColor Gray
Write-Host "Target: $TargetPath" -ForegroundColor Gray
Write-Host ""

if (-not (Test-Path $SourcePath)) {
    Write-Host "[ERROR] Source not found: $SourcePath" -ForegroundColor Red
    Write-Host "Run build-backend-binary.ps1 first or set -SourcePath" -ForegroundColor Yellow
    exit 1
}

# Create target directory
if (-not (Test-Path $TargetPath)) {
    New-Item -ItemType Directory -Path $TargetPath -Force | Out-Null
    Write-Host "[OK] Created target: $TargetPath" -ForegroundColor Green
}

# Copy files: dist (no-source) or src, migrations, scripts, package.json, .env.example, README, DEPLOYMENT (never copy .env, node_modules)
Write-Host "Copying backend files..." -ForegroundColor Yellow
$copyItems = @("dist", "src", "migrations", "scripts", "package.json", "package-lock.json", ".env.example", "README.md", "DEPLOYMENT.md")
foreach ($item in $copyItems) {
    $srcItem = Join-Path $SourcePath $item
    if (Test-Path $srcItem) {
        $destItem = Join-Path $TargetPath $item
        if (Test-Path $srcItem -PathType Container) {
            Copy-Item -Path $srcItem -Destination $destItem -Recurse -Force
        } else {
            Copy-Item -Path $srcItem -Destination $destItem -Force
        }
    }
}

# Copy node_modules only if SkipNpmInstall and exists in source
if ($SkipNpmInstall -and (Test-Path (Join-Path $SourcePath "node_modules"))) {
    Write-Host "Copying node_modules..." -ForegroundColor Yellow
    Copy-Item -Path (Join-Path $SourcePath "node_modules") -Destination (Join-Path $TargetPath "node_modules") -Recurse -Force
}

Set-Location $TargetPath

# npm install (unless skipped or we copied node_modules)
if (-not $SkipNpmInstall) {
    Write-Host "Running npm install --omit=dev..." -ForegroundColor Yellow
    npm install --omit=dev
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] npm install failed" -ForegroundColor Red
        exit 1
    }
}

# Create .env from .env.example if not exists
$envExample = Join-Path $TargetPath ".env.example"
$envFile = Join-Path $TargetPath ".env"
if ((Test-Path $envExample) -and -not (Test-Path $envFile)) {
    Copy-Item $envExample $envFile -Force
    Write-Host "[OK] Created .env from .env.example - please edit .env with your DB and JWT settings" -ForegroundColor Yellow
}

# Run migration
if ($RunMigrate) {
    Write-Host "Running migrations..." -ForegroundColor Yellow
    npm run migrate
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[WARN] Migration failed or not configured - check .env (DB_*)" -ForegroundColor Yellow
    } else {
        Write-Host "[OK] Migrations completed" -ForegroundColor Green
    }
}

# Start (optional)
if ($StartAfter) {
    Write-Host "Starting backend (Ctrl+C to stop)..." -ForegroundColor Yellow
    npm start
} else {
    Write-Host ""
    Write-Host "[OK] Backend deployed to: $TargetPath" -ForegroundColor Green
    Write-Host "Next steps:" -ForegroundColor Cyan
    Write-Host "  1. Edit .env with DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET" -ForegroundColor Gray
    Write-Host "  2. Run: cd $TargetPath; npm start" -ForegroundColor Gray
    Write-Host "  3. Or use NSSM/pm2 to run as Windows Service" -ForegroundColor Gray
}
