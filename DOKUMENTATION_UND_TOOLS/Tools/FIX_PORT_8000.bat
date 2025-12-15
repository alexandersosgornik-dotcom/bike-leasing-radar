@echo off
chcp 65001 >nul
echo ============================================
echo Port 8000 Konflikt beheben
echo ============================================
echo.

echo [1/3] Suche Prozesse auf Port 8000...
netstat -ano | findstr :8000

echo.
echo [2/3] Versuche Prozesse auf Port 8000 zu beenden...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8000') do (
    echo Beende Prozess mit PID %%a...
    taskkill /F /PID %%a >nul 2>&1
)

timeout /t 2 /nobreak >nul

echo.
echo [3/3] Pruefe erneut...
netstat -ano | findstr :8000
if %ERRORLEVEL% == 0 (
    echo.
    echo [WARNUNG] Port 8000 ist immer noch belegt!
    echo Moeglicherweise wird er von einem anderen Programm verwendet.
    echo.
    echo Loesungsmoeglichkeiten:
    echo   1. Beende das andere Programm manuell
    echo   2. Verwende einen anderen Port (z.B. 8001)
    echo   3. Starte als Administrator
) else (
    echo.
    echo [OK] Port 8000 ist jetzt frei!
    echo Sie koennen das Backend jetzt starten.
)

echo.
pause

