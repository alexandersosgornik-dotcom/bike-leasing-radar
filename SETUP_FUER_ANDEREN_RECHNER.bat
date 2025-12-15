@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION
set "ROOT=%~dp0"

echo ============================================
echo Bike Leasing Radar - Setup für anderen Rechner
echo ============================================
echo.
echo Dieses Skript kopiert ALLES und richtet es ein.
echo.

REM Frage nach Ziel-Ordner
set /p "ZIEL_ORDNER=Geben Sie den Ziel-Ordner ein (z.B. T:\IT): "

if "%ZIEL_ORDNER%"=="" (
    echo [FEHLER] Kein Ziel-Ordner angegeben
    pause
    exit /b 1
)

REM Pruefe ob Ziel-Ordner existiert
if exist "%ZIEL_ORDNER%" (
    echo [WARNUNG] Ziel-Ordner existiert bereits!
    set /p "OVERWRITE=Moechten Sie ueberschreiben? (j/n): "
    if /i not "!OVERWRITE!"=="j" (
        echo Abgebrochen
        pause
        exit /b 1
    )
    echo Loesche alten Ordner...
    rmdir /s /q "%ZIEL_ORDNER%" 2>nul
    timeout /t 2 /nobreak >nul
)

echo.
echo Erstelle Ziel-Ordner...
mkdir "%ZIEL_ORDNER%" 2>nul
echo.

echo ============================================
echo SCHRITT 1: Kopiere Backend (inkl. Datenbank)
echo ============================================
if exist "%ROOT%backend" (
    echo Kopiere Backend...
    xcopy "%ROOT%backend" "%ZIEL_ORDNER%\backend\" /E /I /Y /Q
    echo [OK] Backend kopiert
) else (
    echo [FEHLER] Backend-Ordner nicht gefunden!
    pause
    exit /b 1
)
echo.

echo ============================================
echo SCHRITT 2: Kopiere Frontend (OHNE node_modules)
echo ============================================
if exist "%ROOT%frontend" (
    echo Kopiere Frontend...
    mkdir "%ZIEL_ORDNER%\frontend" 2>nul
    
    REM Kopiere src
    if exist "%ROOT%frontend\src" (
        xcopy "%ROOT%frontend\src" "%ZIEL_ORDNER%\frontend\src\" /E /I /Y /Q
    )
    
    REM Kopiere public
    if exist "%ROOT%frontend\public" (
        xcopy "%ROOT%frontend\public" "%ZIEL_ORDNER%\frontend\public\" /E /I /Y /Q
    )
    
    REM Kopiere alle wichtigen Dateien
    for %%f in (package.json package-lock.json vite.config.js index.html .env) do (
        if exist "%ROOT%frontend\%%f" (
            copy "%ROOT%frontend\%%f" "%ZIEL_ORDNER%\frontend\" /Y >nul 2>&1
        )
    )
    
    echo [OK] Frontend kopiert
) else (
    echo [FEHLER] Frontend-Ordner nicht gefunden!
    pause
    exit /b 1
)
echo.

echo ============================================
echo SCHRITT 3: Kopiere wichtige Dateien
echo ============================================
echo Kopiere Start-Skripte und Konfiguration...

REM Kopiere alle .bat Dateien
for %%f in ("%ROOT%*.bat") do (
    copy "%%f" "%ZIEL_ORDNER%\" /Y >nul 2>&1
)

REM Kopiere andere wichtige Dateien
for %%f in (requirements.txt *.md *.txt) do (
    if exist "%ROOT%%%f" (
        copy "%ROOT%%%f" "%ZIEL_ORDNER%\" /Y >nul 2>&1
    )
)

REM Kopiere DOKUMENTATION_UND_TOOLS falls vorhanden
if exist "%ROOT%DOKUMENTATION_UND_TOOLS" (
    xcopy "%ROOT%DOKUMENTATION_UND_TOOLS" "%ZIEL_ORDNER%\DOKUMENTATION_UND_TOOLS\" /E /I /Y /Q >nul
)

echo [OK] Wichtige Dateien kopiert
echo.

echo ============================================
echo SCHRITT 4: IP-Adresse konfigurieren
echo ============================================
echo.
echo Bitte geben Sie die IP-Adresse des ZIEL-Rechners ein.
echo Tipp: Auf dem Ziel-Rechner ausfuehren: ipconfig
echo.
set /p "ZIEL_IP=IP-Adresse des Ziel-Rechners (z.B. 192.168.1.100): "

if "%ZIEL_IP%"=="" (
    echo [WARNUNG] Keine IP angegeben - verwende localhost
    set "ZIEL_IP=localhost"
)

REM Erstelle .env-Datei im Frontend
echo VITE_API_URL=http://%ZIEL_IP%:8000 > "%ZIEL_ORDNER%\frontend\.env"
echo [OK] Frontend .env-Datei erstellt mit IP: %ZIEL_IP%
echo.

echo ============================================
echo SCHRITT 5: Erstelle Setup-Skript für Ziel-Rechner
echo ============================================
(
    echo @echo off
    echo chcp 65001 ^>nul
    echo setlocal
    echo set "ROOT=%%~dp0"
    echo.
    echo echo ============================================
    echo echo Bike Leasing Radar - Setup
    echo echo ============================================
    echo echo.
    echo.
    echo REM Pruefe Python
    echo python --version ^>nul 2^>^&1
    echo if errorlevel 1 ^(
    echo     echo [FEHLER] Python ist nicht installiert!
    echo     echo Bitte installieren Sie Python von python.org
    echo     pause
    echo     exit /b 1
    echo ^)
    echo.
    echo REM Pruefe Node.js
    echo node --version ^>nul 2^>^&1
    echo if errorlevel 1 ^(
    echo     echo [FEHLER] Node.js ist nicht installiert!
    echo     echo Bitte installieren Sie Node.js von nodejs.org
    echo     pause
    echo     exit /b 1
    echo ^)
    echo.
    echo echo [1/3] Erstelle Python-Umgebung...
    echo if not exist "venv" ^(
    echo     python -m venv venv
    echo     echo [OK] Virtuelle Umgebung erstellt
    echo ^) else ^(
    echo     echo [INFO] Virtuelle Umgebung existiert bereits
    echo ^)
    echo.
    echo echo [2/3] Installiere Python-Abhaengigkeiten...
    echo call venv\Scripts\activate.bat
    echo pip install --upgrade pip --quiet
    echo pip install -r requirements.txt
    echo if errorlevel 1 ^(
    echo     echo [FEHLER] Installation fehlgeschlagen
    echo     pause
    echo     exit /b 1
    echo ^)
    echo echo [OK] Python-Abhaengigkeiten installiert
    echo.
    echo echo [3/3] Installiere Frontend-Abhaengigkeiten...
    echo cd frontend
    echo call npm install
    echo if errorlevel 1 ^(
    echo     echo [FEHLER] Installation fehlgeschlagen
    echo     cd ..
    echo     pause
    echo     exit /b 1
    echo ^)
    echo echo [OK] Frontend-Abhaengigkeiten installiert
    echo cd ..
    echo.
    echo echo ============================================
    echo echo Setup erfolgreich abgeschlossen!
    echo echo ============================================
    echo echo.
    echo echo Starten Sie jetzt: START_TOOL_AUTO.bat
    echo pause
) > "%ZIEL_ORDNER%\SETUP_AUF_ZIEL_RECHNER.bat"

echo [OK] Setup-Skript erstellt
echo.

echo ============================================
echo SCHRITT 6: Erstelle Anleitung
echo ============================================
(
    echo ============================================
    echo ANLEITUNG FÜR ZIEL-RECHNER
    echo ============================================
    echo.
    echo 1. VORAUSSETZUNGEN PRÜFEN:
    echo    - Python muss installiert sein ^(python.org^)
    echo    - Node.js muss installiert sein ^(nodejs.org^)
    echo.
    echo 2. SETUP AUSFÜHREN:
    echo    Doppelklick auf: SETUP_AUF_ZIEL_RECHNER.bat
    echo    ^(Installiert alle Abhängigkeiten^)
    echo.
    echo 3. TOOL STARTEN:
    echo    Doppelklick auf: START_TOOL_AUTO.bat
    echo.
    echo 4. BROWSER ÖFFNEN:
    echo    http://%ZIEL_IP%:5173/
    echo.
    echo ============================================
    echo WICHTIG:
    echo ============================================
    echo - Firewall: Port 8000 und 5173 freigeben
    echo - Die Datenbank wurde mitkopiert
    echo - Alle Einstellungen sind übernommen
    echo.
    echo IP-Adresse: %ZIEL_IP%
    echo Frontend: http://%ZIEL_IP%:5173/
    echo Backend: http://%ZIEL_IP%:8000/
) > "%ZIEL_ORDNER%\ANLEITUNG.txt"

echo [OK] Anleitung erstellt
echo.

echo ============================================
echo FERTIG!
echo ============================================
echo.
echo Kopie erstellt in: %ZIEL_ORDNER%
echo.
echo Naechste Schritte auf dem ZIEL-Rechner:
echo.
echo 1. Doppelklick auf: SETUP_AUF_ZIEL_RECHNER.bat
echo    ^(Installiert Python- und Node.js-Abhaengigkeiten^)
echo.
echo 2. Doppelklick auf: START_TOOL_AUTO.bat
echo    ^(Startet das Tool^)
echo.
echo 3. Browser oeffnen: http://%ZIEL_IP%:5173/
echo.
echo Siehe auch: ANLEITUNG.txt
echo.
pause

