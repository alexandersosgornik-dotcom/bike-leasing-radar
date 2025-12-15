@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION
set "ROOT=%~dp0"

echo ============================================
echo Bike Leasing Radar - Sicheres Backup
echo ============================================
echo.
echo WICHTIG: Dieses Skript erstellt ein sicheres Backup
echo          ohne den Original-Ordner zu beschädigen!
echo.

REM Erstelle Backup-Ordner mit Zeitstempel
for /f "tokens=2-4 delims=/ " %%a in ('date /t') do (set mydate=%%c-%%a-%%b)
for /f "tokens=1-2 delims=/:" %%a in ('time /t') do (set mytime=%%a%%b)
set "mytime=!mytime: =0!"
set "BACKUP_DIR=%~dp0BACKUP_%mydate%_%mytime%"

echo [1/5] Erstelle Backup-Ordner...
mkdir "%BACKUP_DIR%" 2>nul
if errorlevel 1 (
    echo [FEHLER] Konnte Backup-Ordner nicht erstellen
    pause
    exit /b 1
)
echo [OK] Backup-Ordner: %BACKUP_DIR%
echo.

echo [2/5] Kopiere wichtige Dateien...
echo.

REM Kopiere Backend (inkl. Datenbank)
echo   - Backend-Ordner...
if exist "%ROOT%backend" (
    xcopy "%ROOT%backend\*" "%BACKUP_DIR%\backend\" /E /I /Y /Q >nul
    if errorlevel 1 (
        echo [WARNUNG] Backend-Kopie hatte Probleme
    ) else (
        echo [OK] Backend kopiert
    )
) else (
    echo [FEHLER] Backend-Ordner nicht gefunden!
)

REM Kopiere Frontend
echo   - Frontend-Ordner...
if exist "%ROOT%frontend" (
    REM Kopiere Frontend OHNE node_modules (zu groß)
    mkdir "%BACKUP_DIR%\frontend" 2>nul
    xcopy "%ROOT%frontend\src" "%BACKUP_DIR%\frontend\src\" /E /I /Y /Q >nul
    xcopy "%ROOT%frontend\public" "%BACKUP_DIR%\frontend\public\" /E /I /Y /Q >nul
    copy "%ROOT%frontend\package.json" "%BACKUP_DIR%\frontend\" >nul 2>&1
    copy "%ROOT%frontend\package-lock.json" "%BACKUP_DIR%\frontend\" >nul 2>&1
    copy "%ROOT%frontend\vite.config.js" "%BACKUP_DIR%\frontend\" >nul 2>&1
    copy "%ROOT%frontend\index.html" "%BACKUP_DIR%\frontend\" >nul 2>&1
    echo [OK] Frontend kopiert (ohne node_modules)
) else (
    echo [FEHLER] Frontend-Ordner nicht gefunden!
)

REM Kopiere wichtige Root-Dateien
echo   - Wichtige Dateien...
copy "%ROOT%*.bat" "%BACKUP_DIR\" >nul 2>&1
copy "%ROOT%*.md" "%BACKUP_DIR\" >nul 2>&1
copy "%ROOT%*.txt" "%BACKUP_DIR\" >nul 2>&1
copy "%ROOT%requirements.txt" "%BACKUP_DIR\" >nul 2>&1
if exist "%ROOT%venv" (
    echo [INFO] venv wird nicht kopiert (wird neu erstellt)
)
echo [OK] Wichtige Dateien kopiert
echo.

echo [3/5] Prüfe Datenbank...
if exist "%BACKUP_DIR%\backend\sql_app.db" (
    echo [OK] Datenbank gefunden und gesichert!
    for %%A in ("%BACKUP_DIR%\backend\sql_app.db") do (
        set "DB_SIZE=%%~zA"
    )
    echo [INFO] Datenbank-Größe: !DB_SIZE! Bytes
) else (
    echo [WARNUNG] Datenbank nicht gefunden - möglicherweise noch nicht erstellt
)
echo.

echo [4/5] Erstelle Backup-Info...
(
    echo Backup erstellt am: %date% %time%
    echo Original-Ordner: %ROOT%
    echo Backup-Ordner: %BACKUP_DIR%
    echo.
    echo WICHTIGE DATEIEN:
    if exist "%BACKUP_DIR%\backend\sql_app.db" (
        echo [OK] Datenbank: sql_app.db
    ) else (
        echo [FEHLT] Datenbank: sql_app.db
    )
    if exist "%BACKUP_DIR%\backend\service-account-key.json" (
        echo [OK] Google Calendar Key: service-account-key.json
    )
    echo.
    echo ZUM WIEDERHERSTELLEN:
    echo 1. Kopieren Sie den gesamten Backup-Ordner an den gewünschten Ort
    echo 2. Führen Sie SETUP_NEUER_RECHNER.bat aus
    echo 3. Die Datenbank ist bereits enthalten
) > "%BACKUP_DIR%\BACKUP_INFO.txt"
echo [OK] Backup-Info erstellt
echo.

echo [5/5] Prüfe Backup-Vollständigkeit...
set "ERRORS=0"
if not exist "%BACKUP_DIR%\backend" set /a ERRORS+=1
if not exist "%BACKUP_DIR%\frontend" set /a ERRORS+=1
if not exist "%BACKUP_DIR%\START_TOOL_AUTO.bat" set /a ERRORS+=1
if not exist "%BACKUP_DIR%\INSTALL.bat" set /a ERRORS+=1

if %ERRORS% == 0 (
    echo [OK] Backup scheint vollständig zu sein
) else (
    echo [WARNUNG] Backup könnte unvollständig sein (%ERRORS% Probleme gefunden)
)
echo.

echo ============================================
echo Backup abgeschlossen!
echo ============================================
echo.
echo Backup-Ordner: %BACKUP_DIR%
echo.
echo Nächste Schritte:
echo 1. Prüfen Sie den Backup-Ordner
echo 2. Testen Sie die Wiederherstellung (optional)
echo 3. Bewahren Sie den Backup-Ordner sicher auf
echo.
echo WICHTIG: Der Original-Ordner wurde NICHT verändert!
echo.
pause


