# Deploy Full Stack (IIS + MSSQL) Script
# =======================================
# รัน deploy Backend และ/หรือ Frontend สำหรับสภาพแวดล้อม IIS + MSSQL (Express + MSSQL)
# ใช้เมื่อมี delivery binary หรือ build แล้วใน repo

param(
    [ValidateSet("all", "backend", "frontend")]
    [string]$Deploy = "all",
    [string]$BackendTargetPath = "C:\TaxInvoice\backend",
    [string]$FrontendTargetPath = "C:\TaxInvoice\frontend\dist",
    [string]$BackendSourcePath = "",
    [string]$FrontendSourcePath = "",
    [switch]$BackendSkipNpmInstall = $false,
    [switch]$BackendRunMigrate = $true,
    [switch]$BackendStartAfter = $false
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $ScriptDir

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Deploy IIS + MSSQL (Express + MSSQL)" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Deploy: $Deploy" -ForegroundColor Gray
Write-Host ""

if ($Deploy -eq "all" -or $Deploy -eq "backend") {
    $backendArgs = @("-TargetPath", $BackendTargetPath)
    if ($BackendSourcePath) { $backendArgs += "-SourcePath", $BackendSourcePath }
    if ($BackendSkipNpmInstall) { $backendArgs += "-SkipNpmInstall" }
    if ($BackendRunMigrate) { $backendArgs += "-RunMigrate" }
    if ($BackendStartAfter) { $backendArgs += "-StartAfter" }
    & (Join-Path $ScriptDir "deploy-backend.ps1") @backendArgs
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

if ($Deploy -eq "all" -or $Deploy -eq "frontend") {
    $frontendArgs = @("-TargetPath", $FrontendTargetPath)
    if ($FrontendSourcePath) { $frontendArgs += "-SourcePath", $FrontendSourcePath }
    & (Join-Path $ScriptDir "deploy-frontend-iis.ps1") @frontendArgs
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Write-Host ""
Write-Host "Deploy completed." -ForegroundColor Green
Write-Host "See docs/INSTALLATION-GUIDE-IIS-MSSQL.md and docs/DEPLOYMENT.md for IIS and reverse proxy setup." -ForegroundColor Gray
