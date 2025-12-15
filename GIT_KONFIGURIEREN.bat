@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION
set "ROOT=%~dp0"

echo ============================================
echo Bike Leasing Radar - Git Konfiguration
echo ============================================
echo.

REM Pruefe ob Git installiert ist
git --version >nul 2>&1
if errorlevel 1 (
    echo [FEHLER] Git ist nicht installiert!
    pause
    exit /b 1
)

echo ============================================
echo SCHRITT 1: Benutzer-Informationen
echo ============================================
echo.

set /p "USER_NAME=Ihr Name (Enter fuer Standard): "
if "!USER_NAME!"=="" (
    set "USER_NAME=Alexander Sosgornik"
)

set /p "USER_EMAIL=Ihre E-Mail (Enter fuer Standard): "
if "!USER_EMAIL!"=="" (
    set "USER_EMAIL=alexander.sosgornik@wecycle.de"
)

echo.
echo [INFO] Konfiguriere Git mit:
echo        Name: !USER_NAME!
echo        E-Mail: !USER_EMAIL!
echo.

REM Konfiguriere global
git config --global user.name "!USER_NAME!"
git config --global user.email "!USER_EMAIL!"

if errorlevel 1 (
    echo [FEHLER] Konfiguration fehlgeschlagen!
    pause
    exit /b 1
)

echo [OK] Git konfiguriert!
echo.

echo ============================================
echo SCHRITT 2: Weitere Einstellungen (optional)
echo ============================================
echo.

set /p "AUTO_CRLF=Windows-Zeilenenden automatisch konvertieren? (j/n): "
if /i "!AUTO_CRLF!"=="j" (
    git config --global core.autocrlf true
    echo [OK] Auto-CRLF aktiviert
) else (
    git config --global core.autocrlf false
    echo [OK] Auto-CRLF deaktiviert
)

echo.

echo ============================================
echo FERTIG!
echo ============================================
echo.
echo Git ist jetzt konfiguriert!
echo.
echo Sie koennen jetzt:
echo 1. GIT_ERSTER_COMMIT.bat ausfuehren
echo 2. Oder: GIT_COMMIT_UND_PUSH.bat verwenden
echo.
pause

