@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js nicht gefunden. https://nodejs.org/ & pause & exit /b 1)
where npm >nul 2>nul || (echo npm nicht gefunden. Bitte Node.js installieren. & pause & exit /b 1)
echo Installiere Pakete...
npm.cmd install --no-audit --no-fund
echo Starte Dev-Server...
npm.cmd run dev
