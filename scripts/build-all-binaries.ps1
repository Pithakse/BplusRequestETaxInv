# Build All Binary Packages Script
# ==================================
# สร้าง binary packages สำหรับทั้ง Frontend และ Backend

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Building All Binary Packages" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Build Frontend
Write-Host "Building Frontend Binary..." -ForegroundColor Yellow
& "$PSScriptRoot\build-frontend-binary.ps1"

if ($LASTEXITCODE -ne 0) {
    Write-Host "Frontend build failed!" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Build Backend
Write-Host "Building Backend Binary..." -ForegroundColor Yellow
& "$PSScriptRoot\build-backend-binary.ps1"

if ($LASTEXITCODE -ne 0) {
    Write-Host "Backend build failed!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "All Binary Packages Created!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Frontend: delivery/frontend-binary/" -ForegroundColor Cyan
Write-Host "Backend:  delivery/backend-binary/" -ForegroundColor Cyan
Write-Host ""
