image.png@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION

echo ============================================
echo Bike Leasing Radar - Robuster Server-Start
echo ============================================
echo.

REM Prüfe ob virtuelle Umgebung existiert
if not exist "venv\Scripts\activate.bat" (
    echo [FEHLER] Virtuelle Umgebung nicht gefunden!
    echo Bitte führen Sie zuerst INSTALL.bat aus.
    pause
    exit /b 1
)

REM Aktiviere virtuelle Umgebung
call venv\Scripts\activate.bat

REM Wechsle ins Backend-Verzeichnis
cd backend

REM Prüfe Python-Importe vor dem Start
echo [1/3] Prüfe Backend-Abhängigkeiten...
python -c "from main import app; print('✓ Backend-Import erfolgreich')" 2>nul
if errorlevel 1 (
    echo [WARNUNG] Backend-Import fehlgeschlagen. Versuche trotzdem zu starten...
    echo.
)

REM Initialisiere Datenbank
echo [2/3] Initialisiere Datenbank...
python -c "from database import engine, Base; from models import User, Dataset; Base.metadata.create_all(bind=engine); print('✓ Datenbank erfolgreich initialisiert')" 2>nul
if errorlevel 1 (
    echo [WARNUNG] Datenbank-Initialisierung fehlgeschlagen. Server startet trotzdem...
    echo.
)

echo [3/3] Starte Backend-Server mit Auto-Reload...
echo.
echo ============================================
echo Server läuft auf: http://localhost:8000
echo API-Dokumentation: http://localhost:8000/docs
echo Health-Check: http://localhost:8000/api/health
echo.
echo Drücken Sie STRG+C zum Beenden
echo ============================================
echo.

REM Starte Server mit Auto-Reload und besserem Error Handling
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload --log-level info

REM Falls Server abstürzt, warte kurz und zeige Fehler
if errorlevel 1 (
    echo.
    echo [FEHLER] Server ist abgestürzt!
    echo Prüfen Sie die Fehlermeldungen oben.
    echo.
    pause
)

