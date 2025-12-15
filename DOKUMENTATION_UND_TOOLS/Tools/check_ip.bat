@echo off
echo Ermittle IP-Adresse...
echo.
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i /c:"IPv4"') do (
    set "TEMP_IP=%%a"
    set "TEMP_IP=!TEMP_IP:~1!"
    if not "!TEMP_IP!"=="127.0.0.1" (
        echo Ihre aktuelle IP-Adresse: !TEMP_IP!
        echo.
        echo Moegliche URLs:
        echo   Frontend: http://!TEMP_IP!:5173
        echo   Backend:  http://!TEMP_IP!:8000
        echo.
        goto :found
    )
)
echo Keine IP-Adresse gefunden (außer localhost)
:found
echo.
echo Pruefe, ob Server laufen...
netstat -ano | findstr ":8000 :5173"
echo.
pause
