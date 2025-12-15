@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION

echo ============================================
echo Cache komplett löschen
echo ============================================
echo.
echo Dies löscht ALLE Cache-Dateien:
echo   - Vite-Cache (node_modules/.vite/)
echo   - Build-Artefakte (frontend/dist/)
echo   - Browser-Cache (Anleitung wird angezeigt)
echo.

set "ROOT=%~dp0"
set "FRONTEND_DIR=%ROOT%frontend"

echo [1/4] Lösche Vite-Cache...
REM Suche nach Vite-Cache in verschiedenen möglichen Orten
set "VITE_CACHE_FOUND=0"

if exist "%FRONTEND_DIR%\node_modules\.vite" (
    echo   Lösche: node_modules/.vite/
    rmdir /s /q "%FRONTEND_DIR%\node_modules\.vite" 2>nul
    echo   ✓ Vite-Cache gelöscht
    set "VITE_CACHE_FOUND=1"
)

REM Suche auch in versteckten Ordnern
if exist "%FRONTEND_DIR%\.vite" (
    echo   Lösche: .vite/
    rmdir /s /q "%FRONTEND_DIR%\.vite" 2>nul
    echo   ✓ Vite-Cache (.vite/) gelöscht
    set "VITE_CACHE_FOUND=1"
)

REM Suche in node_modules/.vite (mit verstecktem Ordner)
for /d %%d in ("%FRONTEND_DIR%\node_modules\.vite*") do (
    echo   Lösche: %%d
    rmdir /s /q "%%d" 2>nul
    echo   ✓ Vite-Cache gefunden und gelöscht
    set "VITE_CACHE_FOUND=1"
)

if !VITE_CACHE_FOUND! == 0 (
    echo   ℹ Kein Vite-Cache gefunden
)

echo.
echo [2/4] Lösche Build-Artefakte...
if exist "%FRONTEND_DIR%\dist" (
    echo   Lösche: frontend/dist/
    rmdir /s /q "%FRONTEND_DIR%\dist" 2>nul
    echo   ✓ Build-Artefakte gelöscht
) else (
    echo   ℹ Kein dist-Ordner gefunden
)

echo.
echo [3/4] Lösche Python-Cache...
if exist "%ROOT%__pycache__" (
    echo   Lösche: __pycache__/
    rmdir /s /q "%ROOT%__pycache__" 2>nul
    echo   ✓ Python-Cache gelöscht
)
if exist "%ROOT%backend\__pycache__" (
    echo   Lösche: backend/__pycache__/
    rmdir /s /q "%ROOT%backend\__pycache__" 2>nul
    echo   ✓ Backend Python-Cache gelöscht
)

echo.
echo [4/4] Browser-Cache leeren...
echo.
echo ⚠️ WICHTIG: Browser-Cache muss manuell geleert werden!
echo.
echo Schnellste Methode (Hard Reload):
echo   - Chrome/Edge: Drücke Strg+Shift+R oder Strg+F5
echo   - Firefox: Drücke Strg+Shift+R oder Strg+F5
echo.
echo Detaillierte Anleitung für Chrome/Edge:
echo   1. Drücke Strg+Shift+Entf
echo   2. Wähle "Gespeicherte Bilder und Dateien im Cache"
echo   3. Klicke "Daten löschen"
echo.
echo ODER (Entwicklertools):
echo   1. Drücke F12 (Entwicklertools öffnen)
echo   2. Rechtsklick auf den Reload-Button
echo   3. Wähle "Cache leeren und hart neu laden"
echo.
echo Anleitung für Firefox:
echo   1. Drücke Strg+Shift+Entf
echo   2. Wähle "Cache"
echo   3. Klicke "Jetzt löschen"
echo.
echo 💡 TIPP: Nach dem Verschieben in einen neuen Ordner:
echo   1. Führe dieses Skript aus (CLEAR_ALL_CACHE.bat)
echo   2. Starte das Tool neu (START_TOOL_AUTO.bat)
echo   3. Öffne die Anwendung mit Strg+Shift+R (Hard Reload)
echo.

echo ============================================
echo Cache-Bereinigung abgeschlossen!
echo ============================================
echo.
echo Nächste Schritte:
echo   1. Starte das Tool neu (START_TOOL_AUTO.bat)
echo   2. Leere den Browser-Cache (siehe Anleitung oben)
echo   3. Öffne die Anwendung mit Strg+F5 (Hard Reload)
echo.
pause

