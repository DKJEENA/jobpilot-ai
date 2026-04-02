@echo off
title JobPilot AI - Starting...
color 0A

echo.
echo  ========================================
echo    JobPilot AI - Starting...
echo  ========================================
echo.

cd /d "%~dp0"

:: Check if node_modules exists
if not exist "node_modules" (
    echo  Installing dependencies...
    call npm install
    echo.
)

:: Kill any existing instance on port 3000
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000" ^| findstr "LISTENING" 2^>nul') do (
    taskkill /PID %%a /F >nul 2>&1
)

echo  Starting server...
echo.

:: Start server in background and open browser
start /b node server/index.js

:: Wait for server to be ready
timeout /t 3 /nobreak >nul

:: Open browser
start "" "http://localhost:3000"

echo.
echo  ========================================
echo    JobPilot AI is running!
echo    Dashboard: http://localhost:3000
echo  ========================================
echo.
echo  Press Ctrl+C or close this window to stop.
echo.

:: Keep window open
cmd /k
