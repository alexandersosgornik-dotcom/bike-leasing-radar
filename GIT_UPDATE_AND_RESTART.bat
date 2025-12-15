@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION
set "ROOT=%~dp0"

echo ============================================
echo Bike Leasing Radar - Git Update
echo ============================================
echo.
echo Holt neueste Aenderungen und startet Tool neu
echo.

REM Pruefe ob Git installiert ist
git --version >nul 2>&1
if errorlevel 1 (
    echo [FEHLER] Git ist nicht installiert!
    echo Bitte installieren Sie Git von: https://git-scm.com/download/win
    pause
    exit /b 1
)

REM Pruefe ob Git-Repository existiert
if not exist "%ROOT%.git" (
    echo [FEHLER] Kein Git-Repository gefunden!
    echo Bitte fuehren Sie zuerst GIT_SETUP.bat aus.
    pause
    exit /b 1
)

echo ============================================
echo SCHRITT 1: Tool beenden (falls laeuft)
echo ============================================
echo.

REM Pruefe ob Backend laeuft
tasklist /FI "IMAGENAME eq python.exe" /FI "WINDOWTITLE eq *uvicorn*" 2>nul | find /I "python.exe" >nul
if not errorlevel 1 (
    echo [INFO] Backend laeuft noch - wird beendet...
    REM Versuche Backend zu beenden
    for /f "tokens=2" %%a in ('tasklist /FI "IMAGENAME eq python.exe" /FO LIST ^| findstr /I "PID"') do (
        taskkill /PID %%a /F >nul 2>&1
    )
    timeout /t 2 /nobreak >nul
)

REM Pruefe ob Frontend laeuft
tasklist /FI "IMAGENAME eq node.exe" 2>nul | find /I "node.exe" >nul
if not errorlevel 1 (
    echo [INFO] Frontend laeuft noch - wird beendet...
    REM Versuche Frontend zu beenden
    for /f "tokens=2" %%a in ('tasklist /FI "IMAGENAME eq node.exe" /FO LIST ^| findstr /I "PID"') do (
        taskkill /PID %%a /F >nul 2>&1
    )
    timeout /t 2 /nobreak >nul
)

echo [OK] Tool beendet
echo.

echo ============================================
echo SCHRITT 2: Git Pull (Aenderungen holen)
echo ============================================
echo.

REM Zeige aktuellen Status
echo [INFO] Aktueller Stand:
git status --short
echo.

REM Stash lokale Aenderungen (falls vorhanden)
git stash >nul 2>&1

REM Pull neueste Aenderungen
echo [INFO] Hole neueste Aenderungen...
git pull
if errorlevel 1 (
    echo [WARNUNG] Git pull fehlgeschlagen!
    echo Moegliche Ursachen:
    echo - Kein Remote-Repository konfiguriert
    echo - Netzwerkprobleme
    echo - Konflikte
    echo.
    echo Versuche trotzdem fortzufahren...
    echo.
)

echo [OK] Git Pull abgeschlossen
echo.

echo ============================================
echo SCHRITT 3: Pruefe Abhaengigkeiten
echo ============================================
echo.

REM Pruefe ob package.json geaendert wurde
git diff HEAD@{1} HEAD --name-only | findstr /I "package.json" >nul
if not errorlevel 1 (
    echo [INFO] package.json wurde geaendert - installiere Frontend-Abhaengigkeiten...
    cd frontend
    call npm install
    if errorlevel 1 (
        echo [FEHLER] npm install fehlgeschlagen!
        cd ..
        pause
        exit /b 1
    )
    cd ..
    echo [OK] Frontend-Abhaengigkeiten aktualisiert
) else (
    echo [INFO] Frontend-Abhaengigkeiten unveraendert
)

REM Pruefe ob requirements.txt geaendert wurde
git diff HEAD@{1} HEAD --name-only | findstr /I "requirements.txt" >nul
if not errorlevel 1 (
    echo [INFO] requirements.txt wurde geaendert - installiere Backend-Abhaengigkeiten...
    if exist "venv\Scripts\activate.bat" (
        call venv\Scripts\activate.bat
        pip install -r requirements.txt
        if errorlevel 1 (
            echo [FEHLER] pip install fehlgeschlagen!
            pause
            exit /b 1
        )
        echo [OK] Backend-Abhaengigkeiten aktualisiert
    ) else (
        echo [WARNUNG] venv nicht gefunden - erstelle neue Umgebung...
        python -m venv venv
        call venv\Scripts\activate.bat
        pip install -r requirements.txt
    )
) else (
    echo [INFO] Backend-Abhaengigkeiten unveraendert
)

echo.

echo ============================================
echo SCHRITT 4: Tool neu starten
echo ============================================
echo.

if exist "%ROOT%START_TOOL_AUTO.bat" (
    echo [INFO] Starte Tool neu...
    start "" "%ROOT%START_TOOL_AUTO.bat"
    echo [OK] Tool gestartet
) else (
    echo [FEHLER] START_TOOL_AUTO.bat nicht gefunden!
    echo Bitte starten Sie das Tool manuell.
)

echo.

echo ============================================
echo FERTIG!
echo ============================================
echo.
echo Aenderungen wurden geholt und Tool wurde neu gestartet.
echo.
echo Falls Probleme auftreten:
echo 1. Pruefen Sie die Konsolen-Ausgabe
echo 2. Pruefen Sie ob Ports 8000 und 5173 frei sind
echo 3. Pruefen Sie die Firewall-Einstellungen
echo.
pause

