@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION
set "ROOT=%~dp0"

echo ============================================
echo Bike Leasing Radar - Git Setup
echo ============================================
echo.

REM Pruefe ob Git installiert ist
git --version >nul 2>&1
if errorlevel 1 (
    echo [FEHLER] Git ist nicht installiert!
    echo Bitte installieren Sie Git von: https://git-scm.com/download/win
    pause
    exit /b 1
)

echo [OK] Git ist installiert
git --version
echo.

REM Pruefe ob bereits ein Repository existiert
if exist "%ROOT%.git" (
    echo [INFO] Git-Repository existiert bereits
    git status --short
    echo.
    set /p "CONTINUE=Moechten Sie trotzdem das Setup durchfuehren? (j/n): "
    if /i not "!CONTINUE!"=="j" (
        echo Abgebrochen
        pause
        exit /b 0
    )
) else (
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
echo SCHRITT 1: Pruefe .gitignore
echo ============================================
echo.

if exist "%ROOT%.gitignore" (
    echo [OK] .gitignore vorhanden
    echo [INFO] Wichtige Dateien werden ignoriert:
    echo        - node_modules/
    echo        - venv/
    echo        - sql_app.db (Datenbank)
    echo        - service-account-key.json
    echo        - .env Dateien
) else (
    echo [WARNUNG] .gitignore nicht gefunden!
    echo [INFO] Erstelle .gitignore...
    REM .gitignore sollte bereits existieren, aber falls nicht...
)
echo.

echo ============================================
echo SCHRITT 2: Erste Dateien hinzufuegen
echo ============================================
echo.

echo [INFO] Fuege alle Dateien hinzu (ausser ignorierten)...
git add .
if errorlevel 1 (
    echo [FEHLER] git add fehlgeschlagen!
    pause
    exit /b 1
)

REM Zeige Status
echo.
echo [INFO] Dateien die hinzugefuegt werden:
git status --short
echo.

set /p "COMMIT=Moechten Sie den ersten Commit erstellen? (j/n): "
if /i "!COMMIT!"=="j" (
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
    echo [OK] Erster Commit erstellt
    echo.
)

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
            REM Versuche zu aktualisieren falls bereits vorhanden
            git remote set-url origin "!REMOTE_URL!" 2>nul
        )
        echo [OK] Remote-Repository hinzugefuegt: !REMOTE_URL!
        echo.
        set /p "PUSH=Moechten Sie jetzt pushen? (j/n): "
        if /i "!PUSH!"=="j" (
            git push -u origin master 2>nul
            if errorlevel 1 (
                git push -u origin main 2>nul
            )
            echo [OK] Code gepusht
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
echo.
echo 1. Aenderungen machen
echo 2. git add .
echo 3. git commit -m "Beschreibung der Aenderung"
echo 4. git push (falls Remote konfiguriert)
echo.
echo Auf anderem Rechner:
echo 1. git clone [URL] (oder git pull)
echo 2. npm install (im frontend-Ordner)
echo 3. python -m venv venv (falls noetig)
echo 4. pip install -r requirements.txt
echo.
pause

