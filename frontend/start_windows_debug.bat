@echo on
setlocal ENABLEDELAYEDEXPANSION
cd /d "%~dp0"

set LOG=%cd%\blr_setup.log
echo ================================================== > "%LOG%"
echo Bike Leasing Radar Vite Demo - Setup Log           >> "%LOG%"
echo %DATE% %TIME%                                      >> "%LOG%"
echo ================================================== >> "%LOG%"

where node >nul 2>nul || (
  echo [FEHLER] Node.js nicht gefunden. Installiere von https://nodejs.org/
  pause
  exit /b 1
)
where npm >nul 2>nul || (
  echo [FEHLER] npm nicht gefunden. Bitte Node.js installieren.
  pause
  exit /b 1
)

echo [INFO] Node-Version:
node -v
echo Node-Version: >> "%LOG%"
node -v >> "%LOG%" 2>&1

echo [INFO] npm-Version:
npm.cmd -v
echo npm-Version: >> "%LOG%"
npm.cmd -v >> "%LOG%" 2>&1

echo [INFO] Setze npm Konfiguration ... (registry/audit/fund/cache) >> "%LOG%"
npm.cmd config set registry https://registry.npmjs.org/        >> "%LOG%" 2>&1
npm.cmd config set audit false                                  >> "%LOG%" 2>&1
npm.cmd config set fund false                                   >> "%LOG%" 2>&1
npm.cmd cache clean --force                                     >> "%LOG%" 2>&1

echo.
echo [SCHRITT] Installiere Pakete (npm install) ...
npm.cmd install --no-audit --no-fund
if errorlevel 1 (
  echo.
  echo [FEHLER] npm install fehlgeschlagen. Auszug aus blr_setup.log:
  echo --------------------------------------------------
  type "%LOG%"
  echo --------------------------------------------------
  echo Der komplette Log steht in: "%LOG%"
  pause
  exit /b 1
)

echo.
echo [OK] Installation fertig.
echo [SCHRITT] Starte Dev-Server (npm run dev) ...
echo (Wenn sich der Browser nicht öffnet: http://localhost:5173)
echo.
npm.cmd run dev

echo.
echo [HINWEIS] Der Dev-Server wurde beendet oder ist nicht gestartet.
echo Prüfe ggf. den Log: "%LOG%"
pause
