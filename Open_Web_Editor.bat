@echo off
title LuminaLab - Web Photo Editor
cd /d "%~dp0"

netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul
if %errorlevel%==0 (
    echo LuminaLab is already running! Opening browser...
    start "" http://localhost:5173
    exit /b 0
)

echo Starting LuminaLab Photo Editor...
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:5173"
npm run dev -- --port 5173 --host
pause
