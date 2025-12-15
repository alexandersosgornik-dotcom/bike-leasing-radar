@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION

set "ROOT=%~dp0"
set "DEV_DIR=%ROOT%..\bike-leasing-windows-DEV"

echo ============================================
echo Entwicklungs-Umgebung einrichten
echo ============================================
echo.
echo Dies erstellt eine separate Entwicklungsumgebung in:
echo %DEV_DIR%
echo.
echo Ports:
echo   - Backend DEV:  8002 (Produktion: 8000)
echo   - Frontend DEV: 5174 (Produktion: 5173)
echo.
pause

echo.
echo [1/4] Erstelle Entwicklungsordner...
if exist "%DEV_DIR%" (
    echo Ordner existiert bereits. Möchten Sie ihn überschreiben?
    echo WARNUNG: Alle Daten im DEV-Ordner werden gelöscht!
    pause
    rmdir /s /q "%DEV_DIR%"
)

mkdir "%DEV_DIR%"

echo [2/4] Kopiere Projektdateien...
echo   (Dies kann einige Minuten dauern...)

REM Erstelle exclude-Liste für Dinge, die nicht kopiert werden sollen
echo venv > "%TEMP%\dev-exclude.txt"
echo node_modules >> "%TEMP%\dev-exclude.txt"
echo __pycache__ >> "%TEMP%\dev-exclude.txt"
echo *.db >> "%TEMP%\dev-exclude.txt"
echo *.log >> "%TEMP%\dev-exclude.txt"
echo .git >> "%TEMP%\dev-exclude.txt"
echo frontend\.env >> "%TEMP%\dev-exclude.txt"
echo backend\.google_credentials.json >> "%TEMP%\dev-exclude.txt"
echo backend\service-account-key.json >> "%TEMP%\dev-exclude.txt"

xcopy "%ROOT%*" "%DEV_DIR%\" /E /I /H /Y /EXCLUDE:"%TEMP%\dev-exclude.txt"

del "%TEMP%\dev-exclude.txt" >nul 2>&1

echo [3/4] Erstelle virtuelle Python-Umgebung für DEV...
cd /d "%DEV_DIR%"
python -m venv venv
call venv\Scripts\activate.bat
pip install --upgrade pip
pip install -r requirements.txt
pip install -r backend\requirements.txt

echo [4/4] Konfiguriere DEV-Umgebung...
echo.
echo Erstelle DEV-Start-Skripte...

REM Erstelle DEV-Start-Skript
(
echo @echo off
echo chcp 65001 ^>nul
echo setlocal ENABLEDELAYEDEXPANSION
echo.
echo set "ROOT=%%~dp0"
echo.
echo echo ============================================
echo echo Bike Leasing Radar - DEV-Umgebung
echo echo ============================================
echo echo.
echo.
echo REM Backend starten auf Port 8002
echo start "Bike Leasing - Backend DEV" cmd /k ^
echo "cd /d %%ROOT%% ^&^& call venv\Scripts\activate.bat ^&^& cd backend ^&^& python -m uvicorn main:app --host 0.0.0.0 --port 8002 --reload --log-level info"
echo.
echo timeout /t 3 /nobreak ^>nul
echo.
echo REM Frontend starten auf Port 5174
echo set VITE_API_URL=http://192.168.1.29:8002
echo start "Bike Leasing - Frontend DEV" cmd /k ^
echo "cd /d %%ROOT%%frontend ^&^& set VITE_API_URL=http://192.168.1.29:8002 ^&^& npm run dev -- --port 5174"
echo.
echo echo.
echo echo DEV-Umgebung gestartet:
echo echo   Frontend: http://192.168.1.29:5174
echo echo   Backend:  http://192.168.1.29:8002
echo echo.
echo pause
) > "%DEV_DIR%\START_DEV.bat"

REM Erstelle Frontend .env für DEV
echo VITE_API_URL=http://192.168.1.29:8002 > "%DEV_DIR%\frontend\.env"

echo.
echo ============================================
echo Entwicklungs-Umgebung erfolgreich erstellt!
echo ============================================
echo.
echo Nächste Schritte:
echo   1. Öffnen Sie: %DEV_DIR%
echo   2. Führen Sie aus: START_DEV.bat
echo   3. Entwickeln Sie weiter in der DEV-Umgebung
echo.
echo WICHTIG:
echo   - DEV verwendet Port 8002 (Backend) und 5174 (Frontend)
echo   - Produktion verwendet Port 8000 (Backend) und 5173 (Frontend)
echo   - Daten werden in separaten Datenbanken gespeichert
echo.
pause

