@echo off
title Lumina Studio - Build Android APK
cd /d "%~dp0mobile"

echo Checking Expo account...
npx eas-cli whoami >nul 2>&1
if %errorlevel% neq 0 (
    echo Please log in to your free Expo account to build the APK in the cloud:
    npx eas-cli login
)

echo Building Android APK via Expo EAS...
npx eas-cli build -p android --profile preview
pause
