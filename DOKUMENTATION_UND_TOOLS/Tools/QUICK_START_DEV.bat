@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION

set "ROOT=%~dp0"
set "DEV_DIR=%ROOT%..\bike-leasing-windows-DEV"

echo ============================================
echo Schnellstart: DEV-Umgebung
echo ============================================
echo.

if not exist "%DEV_DIR%" (
    echo DEV-Umgebung existiert noch nicht!
    echo.
    echo Bitte führen Sie zuerst aus: SETUP_DEV_ENVIRONMENT.bat
    echo.
    pause
    exit /b 1
)

echo Starte DEV-Umgebung...
echo.
echo Backend:  Port 8002
echo Frontend: Port 5174
echo.

cd /d "%DEV_DIR%"

REM Backend starten
start "Bike Leasing - Backend DEV" cmd /k "cd /d %DEV_DIR% ^&^& call venv\Scripts\activate.bat ^&^& cd backend ^&^& python -m uvicorn main:app --host 0.0.0.0 --port 8002 --reload --log-level info"

timeout /t 3 /nobreak >nul

REM Frontend starten
set VITE_API_URL=http://192.168.1.29:8002
echo VITE_API_URL=http://192.168.1.29:8002 > "%DEV_DIR%\frontend\.env"
start "Bike Leasing - Frontend DEV" cmd /k "cd /d %DEV_DIR%\frontend ^&^& set VITE_API_URL=http://192.168.1.29:8002 ^&^& npm run dev -- --port 5174"

echo.
echo ============================================
echo DEV-Umgebung gestartet!
echo ============================================
echo.
echo URLs:
echo   Frontend: http://192.168.1.29:5174
echo   Backend:  http://192.168.1.29:8002/docs
echo.
echo Die Server laufen in separaten Fenstern.
echo.
pause

