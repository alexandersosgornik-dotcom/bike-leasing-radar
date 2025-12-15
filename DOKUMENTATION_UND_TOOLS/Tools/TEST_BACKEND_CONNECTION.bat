@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION

set "ROOT=%~dp0"

echo ============================================
echo Backend-Verbindungstest
echo ============================================
echo.

REM Ermittle die lokale IP-Adresse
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

set "BACKEND_URL=http://!LOCAL_IP!:8000"

echo Teste Backend-Verbindung zu: !BACKEND_URL!
echo.

echo [1/4] Teste GET / (Root-Endpunkt)...
curl -s !BACKEND_URL!/ >nul 2>&1
if %ERRORLEVEL% == 0 (
    echo ✓ GET / funktioniert
    curl -s !BACKEND_URL!/
    echo.
) else (
    echo ✗ GET / fehlgeschlagen
    echo   Bitte pruefen Sie, ob das Backend laeuft.
    echo.
)

echo [2/4] Teste GET /api/health...
curl -s !BACKEND_URL!/api/health >nul 2>&1
if %ERRORLEVEL% == 0 (
    echo ✓ GET /api/health funktioniert
    curl -s !BACKEND_URL!/api/health
    echo.
) else (
    echo ✗ GET /api/health fehlgeschlagen
    echo.
)

echo [3/4] Teste POST /api/test...
curl -s -X POST !BACKEND_URL!/api/test -H "Content-Type: application/json" -d "{}" >nul 2>&1
if %ERRORLEVEL% == 0 (
    echo ✓ POST /api/test funktioniert
    curl -s -X POST !BACKEND_URL!/api/test -H "Content-Type: application/json" -d "{}"
    echo.
) else (
    echo ✗ POST /api/test fehlgeschlagen
    echo   Moeglicherweise CORS-Problem oder Firewall blockiert POST-Requests
    echo.
)

echo [4/4] Teste POST /auth/login-simple...
curl -s -X POST !BACKEND_URL!/auth/login-simple -H "Content-Type: application/json" -d "{\"employee_id\":\"776\"}" >nul 2>&1
if %ERRORLEVEL% == 0 (
    echo ✓ POST /auth/login-simple funktioniert
    curl -s -X POST !BACKEND_URL!/auth/login-simple -H "Content-Type: application/json" -d "{\"employee_id\":\"776\"}"
    echo.
) else (
    echo ✗ POST /auth/login-simple fehlgeschlagen
    echo   Dies ist der Endpunkt, der beim Login verwendet wird.
    echo.
)

echo.
echo ============================================
echo Test abgeschlossen
echo ============================================
echo.
echo WICHTIG: Falls POST-Requests fehlschlagen, pruefen Sie:
echo   1. Windows-Firewall blockiert Port 8000 nicht
echo   2. Backend laeuft mit --host 0.0.0.0 (nicht nur localhost)
echo   3. Kein Antivirus/Proxy blockiert die Verbindung
echo.
pause

