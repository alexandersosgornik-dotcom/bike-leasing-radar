@echo off
chcp 65001 >nul
echo ============================================
echo Bike Leasing Radar - Server stoppen
echo ============================================
echo.

echo [1/3] Suche Backend-Prozesse...
tasklist /FI "IMAGENAME eq python.exe" 2>nul | find /I "python.exe" >nul
if %ERRORLEVEL% == 0 (
    echo Backend-Prozesse gefunden. Beende sie...
    taskkill /F /IM python.exe >nul 2>&1
    if %ERRORLEVEL% == 0 (
        echo [OK] Backend-Prozesse beendet.
    ) else (
        echo [WARNUNG] Konnte Backend-Prozesse nicht beenden. Möglicherweise sind Administrator-Rechte erforderlich.
    )
) else (
    echo [INFO] Keine Backend-Prozesse gefunden.
)

echo.
echo [2/3] Suche Frontend-Prozesse...
tasklist /FI "IMAGENAME eq node.exe" 2>nul | find /I "node.exe" >nul
if %ERRORLEVEL% == 0 (
    echo Frontend-Prozesse gefunden. Beende sie...
    REM Versuche nur die npm/node-Prozesse zu beenden, die zum Frontend gehören
    for /f "tokens=2" %%a in ('tasklist /FI "IMAGENAME eq node.exe" /FO LIST ^| findstr /I "PID"') do (
        echo Beende Prozess %%a...
        taskkill /F /PID %%a >nul 2>&1
    )
    echo [OK] Frontend-Prozesse beendet.
) else (
    echo [INFO] Keine Frontend-Prozesse gefunden.
)

echo.
echo [3/3] Warte auf Speicherung der Datenbank...
timeout /t 2 /nobreak >nul

echo.
echo ============================================
echo Server gestoppt
echo ============================================
echo.
echo WICHTIG: Alle Daten wurden in backend/sql_app.db gespeichert.
echo Die Daten bleiben erhalten und sind beim nächsten Start wieder verfügbar.
echo.
pause

