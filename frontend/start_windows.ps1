$ErrorActionPreference='Stop'
Set-Location -Path $PSScriptRoot
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Host 'Node.js nicht gefunden. https://nodejs.org/' -ForegroundColor Yellow; exit 1 }
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) { Write-Host 'npm nicht gefunden. Bitte Node.js installieren.' -ForegroundColor Yellow; exit 1 }
Write-Host 'Installiere Pakete...' -ForegroundColor Cyan
npm.cmd install --no-audit --no-fund
Write-Host 'Starte Dev-Server auf http://localhost:5173 ...' -ForegroundColor Green
npm.cmd run dev
