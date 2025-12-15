@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION
set "ROOT=%~dp0"

echo ============================================
echo Bike Leasing Radar - Git Quick Commit
echo ============================================
echo.

REM Pruefe ob Git installiert ist
git --version >nul 2>&1
if errorlevel 1 (
    echo [FEHLER] Git ist nicht installiert!
    pause
    exit /b 1
)

REM Pruefe ob Git-Repository existiert
if not exist "%ROOT%.git" (
    echo [FEHLER] Kein Git-Repository gefunden!
    pause
    exit /b 1
)

REM Hole Commit-Nachricht als Parameter oder frage danach
if "%~1"=="" (
    set /p "COMMIT_MSG=Commit-Nachricht: "
) else (
    set "COMMIT_MSG=%~1"
)

if "!COMMIT_MSG!"=="" (
    set "COMMIT_MSG=Update: Code-Aenderungen"
)

REM Add, Commit, Push
git add .
git commit -m "!COMMIT_MSG!"
git push

if errorlevel 1 (
    echo [WARNUNG] Push fehlgeschlagen - Commit wurde lokal erstellt
) else (
    echo [OK] Aenderungen committed und gepusht!
)

pause

