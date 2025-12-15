@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION

set "ROOT=%~dp0"
set "NEW_PORT=8001"

echo ============================================
echo Backend auf Port %NEW_PORT% umstellen
echo ============================================
echo.

echo [1/3] Erstelle Backend .env-Datei mit Port %NEW_PORT%...
echo BACKEND_PORT=%NEW_PORT% > "%ROOT%backend\.env"
echo BACKEND_HOST=0.0.0.0 >> "%ROOT%backend\.env"
echo ENVIRONMENT=development >> "%ROOT%backend\.env"
echo ENABLE_SIMPLE_LOGIN=true >> "%ROOT%backend\.env"

echo [OK] Backend wird auf Port %NEW_PORT% gestartet.

echo.
echo [2/3] Aktualisiere Frontend .env-Datei...
set "LOCAL_IP="
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i /c:"IPv4"') do (
    set "TEMP_IP=%%a"
    set "TEMP_IP=!TEMP_IP:~1!"
    if not "!TEMP_IP!"=="127.0.0.1" (
        set "LOCAL_IP=!TEMP_IP!"
        goto :found_ip
    )
)
:found_ip

if not defined LOCAL_IP set "LOCAL_IP=localhost"

echo VITE_API_URL=http://!LOCAL_IP!:%NEW_PORT% > "%ROOT%frontend\.env"
echo [OK] Frontend wird auf http://!LOCAL_IP!:%NEW_PORT% zeigen.

echo.
echo [3/3] Aktualisiere START_TOOL_AUTO.bat...
REM Diese Datei muss manuell angepasst werden

echo.
echo ============================================
echo Konfiguration abgeschlossen!
echo ============================================
echo.
echo Backend-Port geaendert zu: %NEW_PORT%
echo Frontend wird Backend verwenden: http://!LOCAL_IP!:%NEW_PORT%
echo.
echo WICHTIG: START_TOOL_AUTO.bat muss manuell angepasst werden:
echo   Aendere "--port 8000" zu "--port %NEW_PORT%"
echo.
echo Oder starte das Backend manuell mit:
echo   cd backend
echo   python -m uvicorn main:app --host 0.0.0.0 --port %NEW_PORT%
echo.
pause

