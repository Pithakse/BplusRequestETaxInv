# Deploy Frontend to IIS Script
# =============================
# คัดลอกโฟลเดอร์ dist ไปยังตำแหน่งที่ IIS ใช้ (Physical path ของ Website)
# ใช้กับ IIS + MSSQL: Frontend เป็น static files ใน IIS

param(
    [Parameter(Mandatory=$false)]
    [string]$TargetPath = "C:\TaxInvoice\frontend\dist",
    [Parameter(Mandatory=$false)]
    [string]$SourcePath = ""
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $ScriptDir

if ([string]::IsNullOrWhiteSpace($SourcePath)) {
    $DeliveryFrontend = Join-Path $RootDir "delivery\frontend-binary\dist"
    $RepoFrontendDist = Join-Path $RootDir "frontend\dist"
    if (Test-Path $DeliveryFrontend) {
        $SourcePath = $DeliveryFrontend
    } elseif (Test-Path $RepoFrontendDist) {
        $SourcePath = $RepoFrontendDist
    } else {
        Write-Host "[ERROR] No frontend dist found. Run build-frontend-binary.ps1 or build frontend first." -ForegroundColor Red
        exit 1
    }
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Deploy Frontend to IIS" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Source: $SourcePath" -ForegroundColor Gray
Write-Host "Target: $TargetPath" -ForegroundColor Gray
Write-Host ""

if (-not (Test-Path $SourcePath)) {
    Write-Host "[ERROR] Source not found: $SourcePath" -ForegroundColor Red
    exit 1
}

# Create target parent if needed
$TargetParent = Split-Path -Parent $TargetPath
if (-not (Test-Path $TargetParent)) {
    New-Item -ItemType Directory -Path $TargetParent -Force | Out-Null
}

# If target exists and is a directory, copy contents into it (so IIS path can be the folder)
if (Test-Path $TargetPath) {
    Write-Host "Target exists - copying contents (overwrite)..." -ForegroundColor Yellow
    Copy-Item -Path "$SourcePath\*" -Destination $TargetPath -Recurse -Force
} else {
    New-Item -ItemType Directory -Path $TargetPath -Force | Out-Null
    Copy-Item -Path "$SourcePath\*" -Destination $TargetPath -Recurse -Force
}

Write-Host "[OK] Frontend deployed to: $TargetPath" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps in IIS Manager:" -ForegroundColor Cyan
Write-Host "  1. Add Website (or Application) with Physical path = $TargetPath" -ForegroundColor Gray
Write-Host "  2. Set Default Document: index.html" -ForegroundColor Gray
Write-Host "  3. For SPA: add URL Rewrite rule to redirect to index.html for non-file requests" -ForegroundColor Gray
Write-Host "  4. Ensure VITE_API_BASE_URL was set when frontend was built (calls your Backend URL)" -ForegroundColor Gray
