@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION

echo ============================================
echo Bike Leasing Radar - Alle Server starten
echo (Robust mit Auto-Restart)
echo ============================================
echo.

REM Prüfe ob Node.js installiert ist
where node >nul 2>nul || (
    echo [FEHLER] Node.js nicht gefunden. Installiere von https://nodejs.org/
    pause
    exit /b 1
)

REM Prüfe ob virtuelle Umgebung existiert
if not exist "venv\Scripts\activate.bat" (
    echo [FEHLER] Virtuelle Umgebung nicht gefunden!
    echo Bitte führen Sie zuerst INSTALL.bat aus.
    pause
    exit /b 1
)

REM Starte Backend in neuem Fenster
echo [1/2] Starte Backend-Server...
echo Pruefe Python und virtuelle Umgebung...
cd /d %~dp0
call venv\Scripts\activate.bat 2>&1 | findstr /V "^$" || echo [WARNUNG] Virtuelle Umgebung konnte nicht aktiviert werden
python --version 2>&1 || echo [FEHLER] Python nicht gefunden
where python 2>&1 || echo [FEHLER] Python nicht im PATH
cd backend
python -c "import sys; print('Python-Pfad:', sys.executable)" 2>&1 || echo [FEHLER] Python-Import-Test fehlgeschlagen
cd /d %~dp0
start "Bike Leasing - Backend" cmd /k "cd /d %~dp0 && call venv\Scripts\activate.bat && cd backend && echo [DEBUG] Arbeitsverzeichnis: && cd && echo [DEBUG] Python-Pfad: && python -c \"import sys; print(sys.executable)\" && echo [DEBUG] Starte Uvicorn... && python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload --log-level info || pause"

REM Warte kurz, damit Backend starten kann
timeout /t 3 /nobreak >nul

REM Frontend-Konfiguration: Backend-URL ermitteln
REM Ermittle die lokale IP-Adresse (ignoriere 127.0.0.1)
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

REM Erstelle/aktualisiere .env-Datei im Frontend
echo VITE_API_URL=http://!LOCAL_IP!:8000 > "%~dp0frontend\.env"
echo Backend-URL in .env gespeichert: http://!LOCAL_IP!:8000

REM Starte Frontend in neuem Fenster
echo [2/2] Starte Frontend-Server...
start "Bike Leasing - Frontend" cmd /k "cd /d %~dp0\frontend && npm run dev"

echo.
echo ============================================
echo Beide Server wurden gestartet!
echo.
echo Backend:  http://!LOCAL_IP!:8000
echo Frontend: http://!LOCAL_IP!:5173
echo.
echo Die Server laufen in separaten Fenstern.
echo Schließen Sie die Fenster, um die Server zu beenden.
echo ============================================
echo.
pause

