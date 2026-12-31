@echo off
title Lumina Studio - Mobile App (iOS / Android / Web)
cd /d "%~dp0mobile"

echo Starting Lumina Studio Mobile (Expo)...
echo Scan the QR code with Expo Go on iOS/Android, or press 'w' for Web preview.
npx expo start
pause
