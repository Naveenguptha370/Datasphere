<#
.SYNOPSIS
    Initializes the DataSphere database (SQLite by default, or PostgreSQL when DATABASE_URL is set),
    runs Alembic migrations, and optionally seeds development demo data.

.EXAMPLE
    .\scripts\setup_db.ps1 -Seed
#>
param(
    [string]$PgHost = "localhost",
    [int]$PgPort = 5432,
    [string]$PgUser = "postgres",
    [string]$DbName = "datasphere",
    [switch]$Seed
)

$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$backendDir = Join-Path $repoRoot "backend"
$envFile = Join-Path $backendDir ".env"
$envExample = Join-Path $backendDir ".env.example"

if (-not (Test-Path $envFile)) {
    Copy-Item $envExample $envFile
    Write-Host "Created backend\.env from backend\.env.example." -ForegroundColor Cyan
}

$dbUrlLine = Get-Content $envFile | Where-Object { $_ -match '^\s*DATABASE_URL\s*=' } | Select-Object -First 1
$dbUrl = if ($dbUrlLine) { ($dbUrlLine -split '=', 2)[1].Trim() } else { "" }

if ($dbUrl -match '^postgresql') {
    $psql = Get-ChildItem "C:\Program Files\PostgreSQL\*\bin\psql.exe" -ErrorAction SilentlyContinue |
        Select-Object -First 1 -ExpandProperty FullName

    if (-not $psql) {
        Write-Error "psql.exe not found under C:\Program Files\PostgreSQL\*. Please add PostgreSQL bin to PATH."
    }

    Write-Host "Ensuring PostgreSQL database '$DbName' exists..." -ForegroundColor Magenta
    $exists = & $psql -h $PgHost -p $PgPort -U $PgUser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$DbName'"
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Failed to connect to PostgreSQL as '$PgUser'. Verify DATABASE_URL credentials."
    }

    if ($exists.Trim() -ne "1") {
        & $psql -h $PgHost -p $PgPort -U $PgUser -d postgres -c "CREATE DATABASE $DbName;"
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
        Write-Host "Created database '$DbName'." -ForegroundColor Green
    } else {
        Write-Host "Database '$DbName' already exists." -ForegroundColor Green
    }
} else {
    Write-Host "Using zero-config local SQLite database (backend\datasphere_dev.db)." -ForegroundColor Cyan
}

Push-Location $backendDir
try {
    Write-Host "Running Alembic migrations..." -ForegroundColor Magenta
    .\.venv\Scripts\alembic.exe upgrade head
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
finally {
    Pop-Location
}

if ($Seed) {
    Write-Host "Seeding development demo records..." -ForegroundColor Magenta
    & (Join-Path $backendDir ".venv\Scripts\python.exe") (Join-Path $PSScriptRoot "seed_dev.py")
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Write-Host "Database setup complete." -ForegroundColor Green
