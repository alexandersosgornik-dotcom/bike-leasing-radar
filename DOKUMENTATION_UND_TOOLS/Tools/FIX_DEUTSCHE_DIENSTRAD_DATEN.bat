@echo off
echo ================================================================================
echo Deutsche Dienstrad Daten-Fix
echo ================================================================================
echo.
echo Dieses Skript:
echo 1. Berechnet fehlende Enddaten (Start + 3 Jahre)
echo 2. Normalisiert Startdaten ins ISO-Format
echo.
pause

cd backend
echo.
echo [1/2] Berechne fehlende Enddaten...
python fix_deutsche_dienstrad_enddates.py

echo.
echo [2/2] Normalisiere Startdaten...
python fix_deutsche_dienstrad_startdates.py

echo.
echo ================================================================================
echo Fertig!
echo ================================================================================
echo.
echo Bitte laden Sie die Seite im Browser neu (F5), damit die Aenderungen angezeigt werden.
echo.
pause

