@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION

REM Cache-Bereinigung beim Start (optional - kann auskommentiert werden)
REM Um Cache-Bereinigung zu deaktivieren, kommentiere die nächsten Zeilen aus:
REM call "%~dp0CLEAR_ALL_CACHE.bat" >nul 2>&1

set "ROOT=%~dp0"

echo ============================================
echo Bike Leasing Radar - Auto-Start
echo ============================================
echo.

REM Anforderungen pruefen
where node >nul 2>nul || (
    echo [FEHLER] Node.js nicht gefunden. Installiere es von https://nodejs.org/
    pause
    exit /b 1
)

if not exist "%ROOT%venv\Scripts\activate.bat" (
    echo [FEHLER] Virtuelle Python-Umgebung fehlt.
    echo Fuehre zuerst INSTALL.bat aus.
    pause
    exit /b 1
)

REM Backend starten
echo [1/3] Starte Backend...

REM Pruefe ob Port 8000 frei ist
netstat -ano | findstr :8000 >nul 2>&1
if %ERRORLEVEL% == 0 (
    echo [WARNUNG] Port 8000 ist belegt. Verwende Port 8001...
    set "BACKEND_PORT=8001"
) else (
    set "BACKEND_PORT=8000"
)

echo Backend wird auf Port !BACKEND_PORT! gestartet...
start "Bike Leasing - Backend" cmd /k ^
"cd /d %ROOT% ^&^& call venv\Scripts\activate.bat ^&^& cd backend ^&^& python -m uvicorn main:app --host 0.0.0.0 --port !BACKEND_PORT! --reload --log-level info"

timeout /t 3 /nobreak >nul

REM Frontend-Konfiguration: Backend-URL ermitteln
REM Ermittle die lokale IP-Adresse (ignoriere 127.0.0.1)
set "LOCAL_IP="
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i /c:"IPv4"') do (
    set "TEMP_IP=%%a"
    set "TEMP_IP=!TEMP_IP:~1!"
    REM Ignoriere 127.0.0.1 (localhost)
    if not "!TEMP_IP!"=="127.0.0.1" (
        set "LOCAL_IP=!TEMP_IP!"
        goto :found_ip
    )
)
:found_ip

REM Wenn keine IP gefunden, verwende localhost
if not defined LOCAL_IP set "LOCAL_IP=localhost"

REM Verwende den gleichen Port wie das Backend
if not defined BACKEND_PORT set "BACKEND_PORT=8000"

echo Backend-URL wird auf http://!LOCAL_IP!:!BACKEND_PORT! gesetzt

REM Erstelle/aktualisiere .env-Datei im Frontend
echo VITE_API_URL=http://!LOCAL_IP!:!BACKEND_PORT! > "%ROOT%frontend\.env"
echo Backend-URL in .env gespeichert: http://!LOCAL_IP!:!BACKEND_PORT!

REM WICHTIG: Warte kurz, damit die .env-Datei geschrieben ist
timeout /t 1 /nobreak >nul

REM Pruefe ob Frontend bereits laeuft (und beende es)
tasklist /FI "WINDOWTITLE eq Bike Leasing - Frontend*" 2>nul | find /I "node.exe" >nul
if %ERRORLEVEL% == 0 (
    echo [HINWEIS] Frontend laeuft bereits. Bitte beende es manuell und starte neu.
)

REM Frontend starten
echo [2/3] Starte Frontend...
REM Verwende explizit die .env-Datei durch Setzen der Umgebungsvariable
set VITE_API_URL=http://!LOCAL_IP!:!BACKEND_PORT!
start "Bike Leasing - Frontend" cmd /k ^
"cd /d %ROOT%frontend ^&^& set VITE_API_URL=http://!LOCAL_IP!:!BACKEND_PORT! ^&^& npm run dev"

REM Browser oeffnen
echo [3/3] Oeffne Browser...
echo.
echo Frontend-URL: http://!LOCAL_IP!:5173/
echo Backend-URL: http://!LOCAL_IP!:!BACKEND_PORT!/
echo.
if defined LOCAL_IP (
    start "" "http://!LOCAL_IP!:5173/"
) else (
    start "" "http://localhost:5173/"
)

echo.
echo Alle Prozesse wurden gestartet.
echo Die Server laufen in eigenen Fenstern, schliesse diese zum Beenden.
echo.
pause

