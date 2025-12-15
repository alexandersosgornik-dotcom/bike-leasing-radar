@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION

set "ROOT=%~dp0"

echo ============================================
echo Intelligentes Sync: DEV → Produktion
echo ============================================
echo.

REM Prüfe ob Python verfügbar ist
python --version >nul 2>&1
if errorlevel 1 (
    echo FEHLER: Python nicht gefunden!
    echo Bitte installieren Sie Python oder verwenden Sie das Batch-Skript.
    pause
    exit /b 1
)

REM Aktiviere virtuelle Umgebung falls vorhanden
if exist "%ROOT%venv\Scripts\activate.bat" (
    call "%ROOT%venv\Scripts\activate.bat"
)

REM Führe Python-Skript aus
python "%ROOT%sync_dev_to_production.py"

if errorlevel 1 (
    echo.
    echo FEHLER beim Sync!
    pause
    exit /b 1
)
