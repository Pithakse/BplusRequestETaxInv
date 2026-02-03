# Start Frontend Dev Server
# รันจากโฟลเดอร์ scripts/ หรือจาก root ของโปรเจกต์

$ErrorActionPreference = "Stop"
$RootDir = if (Test-Path (Join-Path $PSScriptRoot "..\index.html")) {
    (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
} else {
    $PSScriptRoot
}

$PackageJson = Join-Path $RootDir "package.json"
if (-not (Test-Path $PackageJson)) {
    Write-Host "ไม่พบ package.json ใน $RootDir" -ForegroundColor Red
    exit 1
}

Write-Host "Project root: $RootDir" -ForegroundColor Cyan
Set-Location $RootDir

if (-not (Test-Path (Join-Path $RootDir "node_modules"))) {
    Write-Host "กำลัง npm install..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) { exit 1 }
}

Write-Host "กำลังเริ่ม Vite dev server (พอร์ต 5173)..." -ForegroundColor Yellow
Write-Host "เมื่อเห็น 'Local: http://localhost:5173/' ให้เปิด Browser ไปที่ URL นั้น" -ForegroundColor Green
Write-Host ""
npm run dev
