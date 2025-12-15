@echo off
chcp 65001 >nul
echo ============================================
echo Bike Leasing Radar - Server starten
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

REM Initialisiere Datenbank
echo [1/2] Initialisiere Datenbank...
python -c "from database import engine, Base; from models import User, Dataset; Base.metadata.create_all(bind=engine); print('Datenbank erfolgreich initialisiert')"
if errorlevel 1 (
    echo [FEHLER] Datenbank-Initialisierung fehlgeschlagen!
    echo Bitte prüfen Sie Ihre PostgreSQL-Verbindung in der .env Datei.
    pause
    exit /b 1
)

echo.
echo [2/2] Starte Backend-Server...
echo.
echo ============================================
echo Server läuft auf: http://localhost:8000
echo API-Dokumentation: http://localhost:8000/docs
echo.
echo Für Netzwerkzugriff verwenden Sie:
echo http://[IHRE-IP-ADRESSE]:8000
echo.
echo Drücken Sie STRG+C zum Beenden
echo ============================================
echo.

REM Starte Server
uvicorn main:app --host 0.0.0.0 --port 8000
