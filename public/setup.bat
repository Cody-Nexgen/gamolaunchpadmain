@echo off
title Gamo Launchpad Setup
color 0b

echo ==========================================
echo       Gamo Launchpad Auto-Setup
echo ==========================================
echo.

:: 1. Check for Node.js
echo [*] Checking for Node.js...
node -v >nul 2>&1
if %errorlevel% neq 0 (
    color 0c
    echo [!] Node.js is NOT installed!
    echo.
    echo Please download and install Node.js from: https://nodejs.org/
    echo.
    pause
    exit
)
echo [OK] Node.js is installed.
echo.

:: 2. Install Root Dependencies (Website)
echo [*] Installing Website Dependencies...
call npm install
if %errorlevel% neq 0 (
    color 0c
    echo [!] Failed to install website dependencies.
    pause
    exit
)
echo [OK] Website dependencies installed.
echo.

:: 3. Install Bot Dependencies
echo [*] Installing Bot Dependencies...
cd discord-access-bot
call npm install
if %errorlevel% neq 0 (
    color 0c
    echo [!] Failed to install bot dependencies.
    cd ..
    pause
    exit
)
cd ..
echo [OK] Bot dependencies installed.
echo.

:: 4. Start Services
echo ==========================================
echo       Starting Services...
echo ==========================================
echo.
echo [-] Launching Website...
start "Gamo Website" cmd /k "npm start"

echo [-] Launching Discord Bot...
cd discord-access-bot
start "Gamo Bot" cmd /k "npm start"
cd ..

echo.
echo [SUCCESS] All services started! 
echo You can close this window.
echo.
pause
