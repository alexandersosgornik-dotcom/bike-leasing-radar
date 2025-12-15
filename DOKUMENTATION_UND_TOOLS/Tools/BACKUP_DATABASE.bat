@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION

set "ROOT=%~dp0"
set "BACKUP_DIR=%ROOT%backups"
set "DB_FILE=%ROOT%backend\sql_app.db"
set "TIMESTAMP=%date:~-4,4%%date:~-7,2%%date:~-10,2%_%time:~0,2%%time:~3,2%%time:~6,2%"
set "TIMESTAMP=!TIMESTAMP: =0!"
set "BACKUP_FILE=!BACKUP_DIR!\sql_app_backup_!TIMESTAMP!.db"

echo ============================================
echo Datenbank-Backup erstellen
echo ============================================
echo.

if not exist "%DB_FILE%" (
    echo [FEHLER] Datenbank-Datei nicht gefunden: %DB_FILE%
    echo Bitte stellen Sie sicher, dass der Server mindestens einmal gestartet wurde.
    pause
    exit /b 1
)

echo [1/3] Erstelle Backup-Verzeichnis...
if not exist "!BACKUP_DIR!" (
    mkdir "!BACKUP_DIR!"
    echo [OK] Backup-Verzeichnis erstellt: !BACKUP_DIR!
) else (
    echo [OK] Backup-Verzeichnis existiert bereits.
)

echo.
echo [2/3] Kopiere Datenbank...
copy "%DB_FILE%" "!BACKUP_FILE!" >nul 2>&1
if %ERRORLEVEL% == 0 (
    echo [OK] Backup erstellt: !BACKUP_FILE!
) else (
    echo [FEHLER] Backup konnte nicht erstellt werden.
    echo Möglicherweise ist die Datenbank-Datei gesperrt (Server läuft noch?).
    pause
    exit /b 1
)

echo.
echo [3/3] Pruefe Backup-Groesse...
for %%A in ("!BACKUP_FILE!") do set "BACKUP_SIZE=%%~zA"
echo Backup-Groesse: !BACKUP_SIZE! Bytes

echo.
echo ============================================
echo Backup erfolgreich erstellt!
echo ============================================
echo.
echo Backup-Datei: !BACKUP_FILE!
echo.
echo TIPP: Kopieren Sie diese Datei an einen sicheren Ort (z.B. Cloud-Speicher).
echo.
pause

