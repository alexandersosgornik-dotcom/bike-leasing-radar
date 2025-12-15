@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION
set "ROOT=%~dp0"

echo ============================================
echo Bike Leasing Radar - Professionelle Kopie
echo ============================================
echo.
echo PROFESSIONELLER WEG:
echo - Kopiert nur den Code (OHNE node_modules und venv)
echo - Diese werden auf dem Ziel-Rechner neu installiert
echo - Schneller, sauberer, weniger Fehleranfaellig
echo.

REM Frage nach Ziel-Ordner
set /p "ZIEL_ORDNER=Geben Sie den Ziel-Ordner ein (z.B. Z:\AlexanderSosgornik\Tool): "

if "%ZIEL_ORDNER%"=="" (
    echo [FEHLER] Kein Ziel-Ordner angegeben
    pause
    exit /b 1
)

echo.
echo ============================================
echo SCHRITT 1: Code kopieren (OHNE node_modules und venv)
echo ============================================
echo.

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

echo Erstelle Ziel-Ordner...
mkdir "%ZIEL_ORDNER%" 2>nul
if errorlevel 1 (
    echo [FEHLER] Konnte Ziel-Ordner nicht erstellen
    pause
    exit /b 1
)
echo [OK] Ziel-Ordner erstellt
echo.

echo [1/4] Kopiere Backend (inkl. Datenbank)...
if exist "%ROOT%backend" (
    xcopy "%ROOT%backend\*" "%ZIEL_ORDNER%\backend\" /E /I /Y /Q
    if errorlevel 1 (
        echo [FEHLER] Backend-Kopie fehlgeschlagen!
        pause
        exit /b 1
    )
    echo [OK] Backend kopiert
) else (
    echo [FEHLER] Backend-Ordner nicht gefunden!
    pause
    exit /b 1
)

echo [2/4] Kopiere Frontend (OHNE node_modules)...
if not exist "%ROOT%frontend" (
    echo [FEHLER] Frontend-Ordner im Original nicht gefunden!
    pause
    exit /b 1
)

mkdir "%ZIEL_ORDNER%\frontend" 2>nul

REM Kopiere nur wichtige Ordner und Dateien
if exist "%ROOT%frontend\src" (
    xcopy "%ROOT%frontend\src" "%ZIEL_ORDNER%\frontend\src\" /E /I /Y /Q
)
if exist "%ROOT%frontend\public" (
    xcopy "%ROOT%frontend\public" "%ZIEL_ORDNER%\frontend\public\" /E /I /Y /Q
)

REM Kopiere Konfigurationsdateien
if exist "%ROOT%frontend\package.json" (
    copy "%ROOT%frontend\package.json" "%ZIEL_ORDNER%\frontend\" /Y >nul 2>&1
)
if exist "%ROOT%frontend\package-lock.json" (
    copy "%ROOT%frontend\package-lock.json" "%ZIEL_ORDNER%\frontend\" /Y >nul 2>&1
)
if exist "%ROOT%frontend\vite.config.js" (
    copy "%ROOT%frontend\vite.config.js" "%ZIEL_ORDNER%\frontend\" /Y >nul 2>&1
)
if exist "%ROOT%frontend\index.html" (
    copy "%ROOT%frontend\index.html" "%ZIEL_ORDNER%\frontend\" /Y >nul 2>&1
)

REM Pruefe ob wichtige Dateien kopiert wurden
if exist "%ZIEL_ORDNER%\frontend\src" (
    if exist "%ZIEL_ORDNER%\frontend\package.json" (
        echo [OK] Frontend kopiert (node_modules wird auf Ziel-Rechner installiert)
    ) else (
        echo [WARNUNG] Frontend kopiert, aber package.json fehlt
    )
) else (
    echo [FEHLER] Frontend-Kopie fehlgeschlagen - src-Ordner fehlt!
    pause
    exit /b 1
)

echo [3/4] Kopiere Start-Skripte und wichtige Dateien...
copy "%ROOT%*.bat" "%ZIEL_ORDNER%\" /Y >nul 2>&1
copy "%ROOT%*.md" "%ZIEL_ORDNER%\" /Y >nul 2>&1
copy "%ROOT%*.txt" "%ZIEL_ORDNER%\" /Y >nul 2>&1
copy "%ROOT%requirements.txt" "%ZIEL_ORDNER%\" /Y >nul 2>&1
if exist "%ROOT%DOKUMENTATION_UND_TOOLS" (
    xcopy "%ROOT%DOKUMENTATION_UND_TOOLS" "%ZIEL_ORDNER%\DOKUMENTATION_UND_TOOLS\" /E /I /Y /Q >nul
)
echo [OK] Alle Dateien kopiert

echo [4/4] Pruefe Vollstaendigkeit...
set "ERRORS=0"
if not exist "%ZIEL_ORDNER%\backend" (
    echo [FEHLER] Backend fehlt!
    set /a ERRORS+=1
) else (
    echo [OK] Backend vorhanden
)
if not exist "%ZIEL_ORDNER%\frontend" (
    echo [FEHLER] Frontend-Ordner fehlt!
    set /a ERRORS+=1
) else (
    echo [OK] Frontend-Ordner vorhanden
    if not exist "%ZIEL_ORDNER%\frontend\src" (
        echo [FEHLER] Frontend src fehlt!
        set /a ERRORS+=1
    ) else (
        echo [OK] Frontend src vorhanden
    )
    if not exist "%ZIEL_ORDNER%\frontend\package.json" (
        echo [FEHLER] package.json fehlt!
        set /a ERRORS+=1
    ) else (
        echo [OK] package.json vorhanden
    )
)
if not exist "%ZIEL_ORDNER%\START_TOOL_AUTO.bat" (
    echo [FEHLER] START_TOOL_AUTO.bat fehlt!
    set /a ERRORS+=1
) else (
    echo [OK] START_TOOL_AUTO.bat vorhanden
)

if %ERRORS% GTR 0 (
    echo.
    echo [FEHLER] Kopie ist unvollstaendig! %ERRORS% Fehler gefunden
    echo Bitte pruefen Sie den Ziel-Ordner: %ZIEL_ORDNER%
    pause
    exit /b 1
)

echo [OK] Alle wichtigen Dateien vorhanden
echo.

echo ============================================
echo SCHRITT 2: IP-Adresse konfigurieren
echo ============================================
echo.

echo Bitte geben Sie die IP-Adresse des ZIEL-Rechners ein.
echo.
echo Tipp: Auf dem Ziel-Rechner ausfuehren: ipconfig
echo       Suchen Sie nach "IPv4-Adresse"
echo.
set /p "ZIEL_IP=IP-Adresse des Ziel-Rechners (z.B. 192.168.1.100): "

if "%ZIEL_IP%"=="" (
    echo [WARNUNG] Keine IP angegeben - verwende localhost
    set "ZIEL_IP=localhost"
)

echo.
echo [INFO] Konfiguriere Backend-URL: http://%ZIEL_IP%:8000
echo.

REM Erstelle .env-Datei im Frontend
echo VITE_API_URL=http://%ZIEL_IP%:8000 > "%ZIEL_ORDNER%\frontend\.env"
echo [OK] Frontend .env-Datei erstellt
echo.

echo ============================================
echo SCHRITT 3: Setup-Skript für Ziel-Rechner erstellen
echo ============================================
echo.

REM Erstelle ein Setup-Skript für den Ziel-Rechner
(
    echo @echo off
    echo chcp 65001 ^>nul
    echo setlocal ENABLEDELAYEDEXPANSION
    echo set "ROOT=%%~dp0"
    echo.
    echo echo ============================================
    echo echo Bike Leasing Radar - Setup auf Ziel-Rechner
    echo echo ============================================
    echo echo.
    echo.
    echo REM Pruefe Python
    echo python --version ^>nul 2^>^&1
    echo if errorlevel 1 ^(
    echo     echo [FEHLER] Python ist nicht installiert!
    echo     pause
    echo     exit /b 1
    echo ^)
    echo.
    echo REM Pruefe Node.js
    echo node --version ^>nul 2^>^&1
    echo if errorlevel 1 ^(
    echo     echo [FEHLER] Node.js ist nicht installiert!
    echo     pause
    echo     exit /b 1
    echo ^)
    echo.
    echo echo [1/3] Erstelle Python-Umgebung...
    echo if not exist "venv" ^(
    echo     python -m venv venv
    echo     echo [OK] Virtuelle Umgebung erstellt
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
    echo echo [4/4] Initialisiere Datenbank...
    echo cd backend
    echo if not exist "sql_app.db" ^(
    echo     python init_data.py
    echo     python init_users.py
    echo     echo [OK] Datenbank erstellt
    echo ^) else ^(
    echo     echo [INFO] Datenbank existiert bereits
    echo ^)
    echo cd ..
    echo.
    echo echo ============================================
    echo echo Setup erfolgreich abgeschlossen!
    echo echo ============================================
    echo echo.
    echo echo Starten Sie jetzt: START_TOOL_AUTO.bat
    echo pause
) > "%ZIEL_ORDNER%\SETUP_AUF_ZIEL_RECHNER.bat"

echo [OK] Setup-Skript erstellt: SETUP_AUF_ZIEL_RECHNER.bat
echo.

echo ============================================
echo SCHRITT 4: Anleitung erstellen
echo ============================================
echo.

(
    echo ============================================
    echo ANLEITUNG FÜR ZIEL-RECHNER
    echo ============================================
    echo.
    echo 1. SETUP AUSFÜHREN:
    echo    Doppelklick auf: SETUP_AUF_ZIEL_RECHNER.bat
    echo    ^(Installiert alle Abhängigkeiten^)
    echo.
    echo 2. TOOL STARTEN:
    echo    Doppelklick auf: START_TOOL_AUTO.bat
    echo.
    echo 3. BROWSER ÖFFNEN:
    echo    http://%ZIEL_IP%:5173/
    echo.
    echo ============================================
    echo WICHTIG:
    echo ============================================
    echo - Python muss installiert sein
    echo - Node.js muss installiert sein
    echo - Firewall: Port 8000 und 5173 freigeben
    echo.
    echo IP-Adresse: %ZIEL_IP%
    echo Frontend: http://%ZIEL_IP%:5173/
    echo Backend: http://%ZIEL_IP%:8000/
) > "%ZIEL_ORDNER%\ANLEITUNG.txt"

echo [OK] Anleitung erstellt: ANLEITUNG.txt
echo.

echo ============================================
echo Fertig!
echo ============================================
echo.
echo Kopie erstellt in: %ZIEL_ORDNER%
echo.
echo PROFESSIONELLER WEG:
echo - Code wurde kopiert (OHNE node_modules und venv)
echo - Diese werden auf dem Ziel-Rechner installiert
echo - Sauberer, schneller, weniger Fehler
echo.
echo Naechste Schritte auf dem ZIEL-Rechner:
echo.
echo 1. Doppelklick auf: SETUP_AUF_ZIEL_RECHNER.bat
echo    ^(Installiert alles automatisch^)
echo.
echo 2. Doppelklick auf: START_TOOL_AUTO.bat
echo    ^(Startet das Tool^)
echo.
echo 3. Browser oeffnen: http://%ZIEL_IP%:5173/
echo.
echo Siehe auch: ANLEITUNG.txt
echo.
pause


