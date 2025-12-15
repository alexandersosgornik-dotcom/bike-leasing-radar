@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION
set "ROOT=%~dp0"

echo ============================================
echo Bike Leasing Radar - Erster Git Commit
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
    echo [INFO] Initialisiere Git-Repository...
    git init
    if errorlevel 1 (
        echo [FEHLER] Git-Initialisierung fehlgeschlagen!
        pause
        exit /b 1
    )
    echo [OK] Git-Repository initialisiert
    echo.
)

echo ============================================
echo SCHRITT 1: Alle Dateien hinzufuegen
echo ============================================
echo.

echo [INFO] Fuege alle Dateien hinzu (ausser ignorierten)...
echo [INFO] Ignoriere problematische Dateien (lange Namen, alte Daten)...
git add . 2>&1 | findstr /V "warning: LF will be replaced" >nul
if errorlevel 1 (
    echo [WARNUNG] Einige Dateien konnten nicht hinzugefuegt werden!
    echo [INFO] Versuche ohne problematische Dateien...
    REM Versuche nochmal, ignoriere Fehler bei bestimmten Dateien
    git add . 2>nul
    if errorlevel 1 (
        echo [FEHLER] git add fehlgeschlagen!
        echo.
        echo Moegliche Loesung:
        echo 1. Pruefen Sie .gitignore
        echo 2. Loeschen Sie Dateien mit sehr langen Namen
        echo 3. Versuchen Sie es erneut
        pause
        exit /b 1
    )
)

echo [OK] Dateien hinzugefuegt
echo.

echo ============================================
echo SCHRITT 2: Ersten Commit erstellen
echo ============================================
echo.

set /p "COMMIT_MSG=Commit-Nachricht (Enter fuer Standard): "
if "!COMMIT_MSG!"=="" (
    set "COMMIT_MSG=Initial commit - Bike Leasing Radar"
)

git commit -m "!COMMIT_MSG!"
if errorlevel 1 (
    echo [FEHLER] Commit fehlgeschlagen!
    pause
    exit /b 1
)

echo [OK] Erster Commit erstellt: !COMMIT_MSG!
echo.

echo ============================================
echo SCHRITT 3: Remote-Repository (optional)
echo ============================================
echo.

set /p "ADD_REMOTE=Moechten Sie ein Remote-Repository hinzufuegen? (j/n): "
if /i "!ADD_REMOTE!"=="j" (
    set /p "REMOTE_URL=GitHub/GitLab URL (z.B. https://github.com/user/repo.git): "
    if not "!REMOTE_URL!"=="" (
        git remote add origin "!REMOTE_URL!" 2>nul
        if errorlevel 1 (
            git remote set-url origin "!REMOTE_URL!" 2>nul
        )
        echo [OK] Remote-Repository hinzugefuegt: !REMOTE_URL!
        echo.
        set /p "PUSH=Moechten Sie jetzt pushen? (j/n): "
        if /i "!PUSH!"=="j" (
            echo [INFO] Pushe zum Remote-Repository...
            git push -u origin master 2>nul
            if errorlevel 1 (
                git push -u origin main 2>nul
                if errorlevel 1 (
                    echo [WARNUNG] Push fehlgeschlagen!
                    echo Versuchen Sie manuell:
                    echo   git push -u origin master
                    echo   oder
                    echo   git push -u origin main
                ) else (
                    echo [OK] Code gepusht (main branch)
                )
            ) else (
                echo [OK] Code gepusht (master branch)
            )
        )
    )
)

echo.
echo ============================================
echo FERTIG!
echo ============================================
echo.
echo Git-Repository ist eingerichtet!
echo.
echo Naechste Schritte:
echo 1. Verwenden Sie GIT_COMMIT_UND_PUSH.bat fuer weitere Aenderungen
echo 2. Oder: GIT_QUICK.bat "Nachricht" fuer schnelle Commits
echo.
pause

