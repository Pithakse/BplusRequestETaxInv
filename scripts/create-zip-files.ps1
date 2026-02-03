# Create ZIP Files from Binary Packages
# =======================================
# สร้าง ZIP files จาก binary packages ที่ build แล้ว

param(
    [string]$ProgramName = "tax-invoice",
    [string]$Version = "1.0.0",
    [switch]$SkipNodeModules = $false
)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Creating ZIP Files from Binary Packages" -ForegroundColor Cyan
Write-Host "Program: $ProgramName | Version: $Version" -ForegroundColor Cyan
if ($SkipNodeModules) {
    Write-Host "Note: Skipping node_modules (will use npm install)" -ForegroundColor Yellow
}
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = (Get-Item (Join-Path $ScriptDir "..")).FullName
$DeliveryDir = Join-Path $RootDir "delivery"
$BuildDate = Get-Date -Format "yyyyMMdd-HHmmss"

# Check if delivery directory exists
if (-not (Test-Path $DeliveryDir)) {
    Write-Host "Error: delivery directory not found!" -ForegroundColor Red
    Write-Host "Please run build-all-binaries.ps1 first." -ForegroundColor Yellow
    exit 1
}

# Create output directory for ZIP files
$ZipOutputDir = Join-Path $RootDir "delivery-zips"
if (-not (Test-Path $ZipOutputDir)) {
    New-Item -ItemType Directory -Path $ZipOutputDir -Force | Out-Null
}

# Frontend ZIP
Write-Host "Creating Frontend ZIP..." -ForegroundColor Yellow
$FrontendSource = Join-Path $DeliveryDir "frontend-binary"
if (Test-Path $FrontendSource) {
    $FrontendZipName = "$ProgramName-frontend-v$Version-$BuildDate.zip"
    $FrontendZipPath = Join-Path $ZipOutputDir $FrontendZipName
    
    # Remove existing ZIP if exists
    if (Test-Path $FrontendZipPath) {
        Remove-Item $FrontendZipPath -Force
    }
    
    Write-Host "  Compressing files..." -ForegroundColor Gray
    Compress-Archive -Path "$FrontendSource\*" -DestinationPath $FrontendZipPath -Force
    $FrontendZipSize = [math]::Round((Get-Item $FrontendZipPath).Length / 1MB, 2)
    Write-Host "  [OK] Created: $FrontendZipName ($FrontendZipSize MB)" -ForegroundColor Green
} else {
    Write-Host "  [ERROR] Frontend binary not found: $FrontendSource" -ForegroundColor Red
}

Write-Host ""

# Backend ZIP
Write-Host "Creating Backend ZIP..." -ForegroundColor Yellow
$BackendSource = Join-Path $DeliveryDir "backend-binary"
if (Test-Path $BackendSource) {
    $BackendZipName = "$ProgramName-backend-v$Version-$BuildDate.zip"
    $BackendZipPath = Join-Path $ZipOutputDir $BackendZipName
    
    # Remove existing ZIP if exists
    if (Test-Path $BackendZipPath) {
        Remove-Item $BackendZipPath -Force
    }
    
    if ($SkipNodeModules) {
        # Create temporary directory without node_modules
        Write-Host "  Creating temporary package without node_modules..." -ForegroundColor Gray
        $TempBackend = Join-Path $env:TEMP "backend-binary-temp-$(Get-Random)"
        New-Item -ItemType Directory -Path $TempBackend -Force | Out-Null
        
        # Copy all files except node_modules
        Get-ChildItem $BackendSource -Exclude "node_modules" | Copy-Item -Destination $TempBackend -Recurse -Force
        
        Write-Host "  Compressing files (without node_modules)..." -ForegroundColor Gray
        Compress-Archive -Path "$TempBackend\*" -DestinationPath $BackendZipPath -Force
        
        # Cleanup
        Remove-Item $TempBackend -Recurse -Force
        
        Write-Host "  Note: node_modules excluded. Recipient must run 'npm install --production' after extraction." -ForegroundColor Yellow
    } else {
        # Compress with node_modules (may take a long time)
        Write-Host "  Compressing files (including node_modules - this may take several minutes)..." -ForegroundColor Gray
        Write-Host "  Please wait, this can take 5-15 minutes depending on node_modules size..." -ForegroundColor Yellow
        
        # Use Start-Job for better progress tracking (alternative approach)
        # For now, use direct compression with timeout handling
        try {
            $CompressJob = Start-Job -ScriptBlock {
                param($Source, $Dest)
                Compress-Archive -Path "$Source\*" -DestinationPath $Dest -Force
            } -ArgumentList $BackendSource, $BackendZipPath
            
            # Wait with timeout (30 minutes max)
            $Timeout = 1800 # 30 minutes in seconds
            $Elapsed = 0
            $CheckInterval = 5 # Check every 5 seconds
            
            while ($CompressJob.State -eq "Running" -and $Elapsed -lt $Timeout) {
                Start-Sleep -Seconds $CheckInterval
                $Elapsed += $CheckInterval
                $Progress = [math]::Min(($Elapsed / $Timeout) * 100, 99)
                Write-Host "  Progress: $([math]::Round($Progress, 1))% (elapsed: $([math]::Round($Elapsed/60, 1)) min)" -ForegroundColor Gray
            }
            
            if ($CompressJob.State -eq "Running") {
                Write-Host "  Warning: Compression taking longer than expected..." -ForegroundColor Yellow
                Write-Host "  You may want to cancel and use -SkipNodeModules option" -ForegroundColor Yellow
            }
            
            # Wait for completion
            Wait-Job $CompressJob -Timeout $Timeout | Out-Null
            
            if ($CompressJob.State -eq "Completed") {
                Receive-Job $CompressJob | Out-Null
                Remove-Job $CompressJob
            } else {
                Stop-Job $CompressJob
                Remove-Job $CompressJob
                throw "Compression job did not complete in time"
            }
        } catch {
            Write-Host "  [ERROR] Compression failed or timed out: $_" -ForegroundColor Red
            Write-Host "  Suggestion: Use -SkipNodeModules option to exclude node_modules" -ForegroundColor Yellow
            Write-Host "  Example: .\create-zip-files.ps1 -SkipNodeModules" -ForegroundColor Yellow
            exit 1
        }
    }
    
    if (Test-Path $BackendZipPath) {
        $BackendZipSize = [math]::Round((Get-Item $BackendZipPath).Length / 1MB, 2)
        Write-Host "  [OK] Created: $BackendZipName ($BackendZipSize MB)" -ForegroundColor Green
    } else {
        Write-Host "  [ERROR] Failed to create backend ZIP" -ForegroundColor Red
    }
} else {
    Write-Host "  [ERROR] Backend binary not found: $BackendSource" -ForegroundColor Red
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "ZIP Files Created Successfully!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Location: $ZipOutputDir" -ForegroundColor Cyan
Write-Host ""
Write-Host "Files:" -ForegroundColor Yellow
Get-ChildItem $ZipOutputDir -Filter "*.zip" | Select-Object Name, @{Name="Size(MB)";Expression={[math]::Round($_.Length/1MB, 2)}} | Format-Table -AutoSize
Write-Host ""

if ($SkipNodeModules) {
    Write-Host "IMPORTANT: Backend ZIP does not include node_modules." -ForegroundColor Yellow
    Write-Host "Recipients must run 'npm install --production' after extraction." -ForegroundColor Yellow
    Write-Host ""
}
