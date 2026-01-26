#!/bin/bash

# Gamo Launchpad Linux Setup
echo "=========================================="
echo "       Gamo Launchpad Linux Setup"
echo "=========================================="
echo ""

# 1. Check for Node.js
if ! command -v node &> /dev/null; then
    echo "[!] Node.js is NOT installed."
    echo "Please install Node.js (v18+ recommended):"
    echo "  curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -"
    echo "  sudo apt-get install -y nodejs"
    exit 1
fi
echo "[OK] Node.js is installed: $(node -v)"

# 2. Check for PM2 (Process Manager)
if ! command -v pm2 &> /dev/null; then
    echo "[*] PM2 is not installed. Installing generically..."
    sudo npm install -g pm2
fi
echo "[OK] PM2 is ready."
echo ""

# 3. Install Website Dependencies
echo "[*] Installing Website Dependencies..."
npm install
if [ $? -ne 0 ]; then
    echo "[!] Failed to install website dependencies."
    exit 1
fi
echo "[OK] Website dependencies installed."

# 4. Install Bot Dependencies
echo "[*] Installing Bot Dependencies..."
cd discord-access-bot
npm install
if [ $? -ne 0 ]; then
    echo "[!] Failed to install bot dependencies."
    cd ..
    exit 1
fi
cd ..
echo "[OK] Bot dependencies installed."
echo ""

# 5. Start Services with PM2
echo "=========================================="
echo "       Starting Services (PM2)"
echo "=========================================="

# Check if already running and delete to restart clean
pm2 delete gamo-site 2>/dev/null
pm2 delete gamo-bot 2>/dev/null

# Start Website
echo "[-] Starting Website..."
pm2 start index.js --name "gamo-site"

# Start Bot
echo "[-] Starting Discord Bot..."
cd discord-access-bot
pm2 start bot.js --name "gamo-bot"
cd ..

# Save PM2 list
pm2 save

echo ""
echo "[SUCCESS] All services started!"
echo "Use 'pm2 list' to check status."
echo "Use 'pm2 logs' to see logs."
echo ""
