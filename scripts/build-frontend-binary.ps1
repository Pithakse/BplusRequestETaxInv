# Build Frontend Binary Package Script
# =====================================
# สร้าง binary package สำหรับ Frontend เพื่อส่งมอบ

param(
    [string]$OutputDir = "delivery/frontend-binary"
)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Building Frontend Binary Package" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Navigate to frontend directory (from scripts directory, go to parent then frontend)
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = (Get-Item (Join-Path $ScriptDir "..")).FullName
$FrontendDir = Join-Path $RootDir "frontend"
Set-Location $FrontendDir

# 2. Install dependencies (including dev dependencies for build)
Write-Host "Installing dependencies... (may take 3-10 min if network slow or Antivirus scanning)" -ForegroundColor Yellow
$InstallStart = Get-Date
$LockFile = Join-Path $FrontendDir "package-lock.json"
if (Test-Path $LockFile) {
    Write-Host "Found package-lock.json, using npm ci..." -ForegroundColor Green
    npm ci
} else {
    Write-Host "package-lock.json not found, using npm install..." -ForegroundColor Yellow
    npm install
}
$InstallElapsed = [math]::Round(((Get-Date) - $InstallStart).TotalMinutes, 1)
Write-Host "  npm install/ci done in $InstallElapsed minutes" -ForegroundColor Gray

# 3. Build frontend
Write-Host "Building frontend... (usually 1-3 min)" -ForegroundColor Yellow
$BuildStart = Get-Date
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Host "Build failed!" -ForegroundColor Red
    Set-Location ..
    exit 1
}
$BuildElapsed = [math]::Round(((Get-Date) - $BuildStart).TotalSeconds, 0)
Write-Host "  vite build done in $BuildElapsed seconds" -ForegroundColor Gray

# 4. Create output directory
Set-Location $RootDir
$OutputPath = Join-Path $RootDir $OutputDir
if (Test-Path $OutputPath) {
    Remove-Item $OutputPath -Recurse -Force
}
New-Item -ItemType Directory -Path $OutputPath -Force | Out-Null

# 5. Copy build output (dist folder and also root for easy deploy)
Write-Host "Copying build output..." -ForegroundColor Yellow
Copy-Item -Path "$FrontendDir/dist" -Destination "$OutputPath/dist" -Recurse -Force
# ใส่ index.html และ assets ที่ root ด้วย เพื่อหลัง unzip ใช้ root เป็น document root ได้เลย
Copy-Item -Path "$FrontendDir/dist/*" -Destination "$OutputPath/" -Recurse -Force

# 6. Copy necessary files (ไม่รวม package.json ตามคำสั่ง)
Write-Host "Copying configuration files..." -ForegroundColor Yellow
Copy-Item -Path "$FrontendDir/.env.example" -Destination "$OutputPath/.env.example" -Force -ErrorAction SilentlyContinue
# web.config สำหรับ IIS SPA rewrite (Vite copy public/ to dist/ แต่ใส่ซ้ำไว้เผื่อ)
if (Test-Path "$FrontendDir/public/web.config") {
    Copy-Item -Path "$FrontendDir/public/web.config" -Destination "$OutputPath/web.config" -Force
    Write-Host "  Copied web.config for IIS SPA rewrite" -ForegroundColor Gray
}

# 7. Create README for binary package
$ReadmeContent = @"
# Frontend Binary Package

## 📦 Package Contents

- \`index.html\` + \`assets/\` ที่ root - ใช้เป็น document root ของ web server ได้เลย
- \`dist/\` - ชุดเดียวกัน (สำรอง)
- \`web.config\` - IIS SPA rewrite (ถ้ามีใน public/)
- \`README.md\` - This file

## 🚀 Deployment

### Option 1: Static Web Server (Nginx, IIS, Apache)

1. ใช้โฟลเดอร์ root ของ package นี้ (ที่มี \`index.html\` และ \`assets/\`) เป็น document root ของ web server ได้เลย หรือจะ copy เฉพาะ \`dist/\` ก็ได้
2. Configure server to serve \`index.html\` for all routes (SPA routing)
3. Set environment variables (see \`.env.example\`)

### Option 2: Node.js Server

1. Install dependencies: \`npm install --production\`
2. Use a static file server like \`serve\`:
   \`\`\`bash
   npm install -g serve
   serve -s dist
   \`\`\`

## ⚙️ Environment Variables

Before deployment, configure environment variables:

\`\`\`env
VITE_USE_API=true
VITE_API_BASE_URL=http://your-backend-url/api
VITE_LIFF_ID=your-line-liff-id
\`\`\`

**Note:** Environment variables must be set at build time, not runtime.
If you need to change them, rebuild the frontend.

## 📋 Build Information

- Build Date: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
- Node Version: $(node --version)
- NPM Version: $(npm --version)

## 📚 Documentation

For detailed documentation, see \`docs/\` in the main repository.
"@

Set-Content -Path "$OutputPath/README.md" -Value $ReadmeContent

# 8. Create deployment guide
$DeployGuide = @"
# Frontend Deployment Guide

## Quick Start

1. Extract this package to your deployment location
2. ใช้ root ของ package (ที่มี \`index.html\`) เป็น document root ของ web server ได้เลย
3. Configure environment variables (if needed, rebuild required)
4. Start web server

## Detailed Steps

### Nginx Configuration

\`\`\`nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/package/root;
    index index.html;

    location / {
        try_files \$uri \$uri/ /index.html;
    }
}
\`\`\`

### IIS Configuration

1. Install URL Rewrite module
2. Add \`web.config\` to package root (หรือ \`dist/\`):
\`\`\`xml
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="React Routes" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
          </conditions>
          <action type="Rewrite" url="/" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
\`\`\`

## Environment Variables

Environment variables are embedded at build time.
To change them, rebuild the frontend with new values.

See \`.env.example\` for available variables.
"@

Set-Content -Path "$OutputPath/DEPLOYMENT.md" -Value $DeployGuide

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "Frontend Binary Package Created!" -ForegroundColor Green
Write-Host "Location: $OutputPath" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

Set-Location $RootDir
