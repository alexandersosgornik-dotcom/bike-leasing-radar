@echo off
echo ================================================================================
echo PDF-ERSTELLUNG - Kurzanleitung
echo ================================================================================
echo.

cd /d "%~dp0backend"

python create_pdf.py

if %ERRORLEVEL% EQU 0 (
    echo.
    echo PDF erfolgreich erstellt!
    pause
) else (
    echo.
    echo PDF-Erstellung fehlgeschlagen! Bitte pruefen Sie die Fehlermeldungen.
    echo.
    echo Moeglicherweise muessen Sie zuerst installieren:
    echo   pip install markdown weasyprint
    pause
    exit /b 1
)

