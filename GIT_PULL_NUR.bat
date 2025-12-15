@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION
set "ROOT=%~dp0"

echo ============================================
echo Bike Leasing Radar - Git Pull (nur Update)
echo ============================================
echo.
echo Holt nur Aenderungen OHNE Tool neu zu starten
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

echo [INFO] Hole neueste Aenderungen...
git pull
if errorlevel 1 (
    echo [WARNUNG] Git pull fehlgeschlagen!
    echo Moegliche Ursachen:
    echo - Kein Remote-Repository konfiguriert
    echo - Netzwerkprobleme
    echo - Konflikte
    pause
    exit /b 1
)

echo.
echo [OK] Aenderungen geholt!
echo.
echo WICHTIG: Tool muss manuell neu gestartet werden, damit Aenderungen wirksam werden.
echo.
pause

