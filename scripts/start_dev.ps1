<#
.SYNOPSIS
    Prepares the local database if needed and starts DataSphere backend & frontend.
#>
$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $repoRoot "backend"
$frontendDir = Join-Path $repoRoot "frontend"
$envFile = Join-Path $backendDir ".env"
$envExample = Join-Path $backendDir ".env.example"
$localDb = Join-Path $backendDir "datasphere_dev.db"

if (-not (Test-Path $envFile)) {
    Copy-Item $envExample $envFile
    Write-Host "Created backend\.env from backend\.env.example." -ForegroundColor Cyan
}

$dbUrlLine = Get-Content $envFile | Where-Object { $_ -match '^\s*DATABASE_URL\s*=' } | Select-Object -First 1
$dbUrl = if ($dbUrlLine) { ($dbUrlLine -split '=', 2)[1].Trim() } else { "" }

if (-not ($dbUrl -match '^postgresql') -and -not (Test-Path $localDb)) {
    Write-Host "First run detected - running migrations and seeding demo data..." -ForegroundColor Cyan
    & (Join-Path $PSScriptRoot "setup_db.ps1") -Seed
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$backendDir'; .\.venv\Scripts\uvicorn.exe app.main:app --reload --host 0.0.0.0 --port 8000"
)

Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$frontendDir'; npm run dev"
)

Write-Host "Started DataSphere Backend (http://localhost:8000) and Frontend (http://localhost:5173)." -ForegroundColor Green
