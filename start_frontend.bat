@echo off
echo =============================================
echo  ISRO IR Vision Platform — Frontend Startup
echo =============================================
echo.

cd /d "%~dp0frontend"

echo [1/2] Installing npm packages...
npm install

echo.
echo [2/2] Starting React dev server on http://localhost:5173
echo.
npm run dev
pause
