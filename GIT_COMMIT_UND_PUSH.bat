@echo off
chcp 65001 >nul
setlocal ENABLEDELAYEDEXPANSION
set "ROOT=%~dp0"

echo ============================================
echo Bike Leasing Radar - Git Commit & Push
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

REM Pruefe ob Git-Repository existiert
if not exist "%ROOT%.git" (
    echo [FEHLER] Kein Git-Repository gefunden!
    echo Bitte fuehren Sie zuerst GIT_SETUP.bat aus.
    pause
    exit /b 1
)

echo ============================================
echo SCHRITT 1: Status anzeigen
echo ============================================
echo.

git status --short
echo.

REM Pruefe ob es Aenderungen gibt (sowohl unstaged als auch staged)
git diff --quiet 2>nul
set "HAS_UNSTAGED=!errorlevel!"
git diff --cached --quiet 2>nul
set "HAS_STAGED=!errorlevel!"

REM Pruefe ob es untracked files gibt
git ls-files --others --exclude-standard | findstr /R "." >nul
set "HAS_UNTRACKED=!errorlevel!"

if "!HAS_UNSTAGED!"=="0" if "!HAS_STAGED!"=="0" if "!HAS_UNTRACKED!"=="1" (
    echo [INFO] Keine Aenderungen gefunden!
    echo.
    set /p "PULL=Moechten Sie trotzdem Pull machen? (j/n): "
    if /i "!PULL!"=="j" (
        git pull 2>nul
        if errorlevel 1 (
            echo [INFO] Kein Remote-Repository konfiguriert oder keine Aenderungen vorhanden
        )
    )
    pause
    exit /b 0
)

echo ============================================
echo SCHRITT 2: Aenderungen hinzufuegen
echo ============================================
echo.

set /p "ADD_ALL=Alle Aenderungen hinzufuegen? (j/n): "
if /i "!ADD_ALL!"=="j" (
    git add .
    echo [OK] Alle Aenderungen hinzugefuegt
) else (
    echo [INFO] Bitte fuegen Sie Aenderungen manuell hinzu:
    echo        git add [Datei]
    echo.
    pause
    exit /b 0
)

echo.

echo ============================================
echo SCHRITT 3: Commit erstellen
echo ============================================
echo.

set /p "COMMIT_MSG=Commit-Nachricht (Enter fuer Standard): "
if "!COMMIT_MSG!"=="" (
    set "COMMIT_MSG=Update: Code-Aenderungen"
)

git commit -m "!COMMIT_MSG!"
if errorlevel 1 (
    echo [FEHLER] Commit fehlgeschlagen!
    pause
    exit /b 1
)

echo [OK] Commit erstellt: !COMMIT_MSG!
echo.

echo ============================================
echo SCHRITT 4: Auf Remote pushen
echo ============================================
echo.

REM Pruefe ob Remote konfiguriert ist
git remote -v >nul 2>&1
if errorlevel 1 (
    echo [WARNUNG] Kein Remote-Repository konfiguriert!
    echo.
    set /p "ADD_REMOTE=Moechten Sie ein Remote-Repository hinzufuegen? (j/n): "
    if /i "!ADD_REMOTE!"=="j" (
        set /p "REMOTE_URL=GitHub/GitLab URL: "
        if not "!REMOTE_URL!"=="" (
            git remote add origin "!REMOTE_URL!"
            echo [OK] Remote-Repository hinzugefuegt
        )
    ) else (
        echo [INFO] Commit wurde lokal erstellt, aber nicht gepusht.
        echo        Fuehren Sie 'git push' manuell aus, wenn Sie ein Remote konfiguriert haben.
        pause
        exit /b 0
    )
)

REM Versuche zu pushen
echo [INFO] Pushe Aenderungen...
git push 2>nul
if errorlevel 1 (
    REM Pruefe ob Remote existiert
    git remote -v >nul 2>&1
    if errorlevel 1 (
        echo [WARNUNG] Kein Remote-Repository konfiguriert!
        echo Commit wurde lokal erstellt.
        echo.
        echo Um zu pushen, fuehren Sie aus:
        echo   git remote add origin [URL]
        echo   git push -u origin master
    ) else (
        REM Versuche mit master branch
        git push -u origin master 2>nul
        if errorlevel 1 (
            REM Versuche mit main branch
            git push -u origin main 2>nul
            if errorlevel 1 (
                echo [WARNUNG] Push fehlgeschlagen!
                echo Moegliche Ursachen:
                echo - Netzwerkprobleme
                echo - Keine Berechtigung
                echo - Branch-Name stimmt nicht
                echo.
                echo Commit wurde lokal erstellt. Versuchen Sie:
                echo   git push -u origin master
                echo   oder
                echo   git push -u origin main
            ) else (
                echo [OK] Aenderungen gepusht (main branch)
            )
        ) else (
            echo [OK] Aenderungen gepusht (master branch)
        )
    )
) else (
    echo [OK] Aenderungen gepusht
)

echo.

echo ============================================
echo FERTIG!
echo ============================================
echo.
echo Aenderungen wurden committed und gepusht!
echo.
echo Naechste Schritte auf anderem Rechner:
echo 1. GIT_PULL_NUR.bat ausfuehren
echo 2. Oder: GIT_UPDATE_AND_RESTART.bat ausfuehren
echo.
pause

