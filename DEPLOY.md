# Gamo Launchpad - Ultimate Deployment Guide

Welcome to the comprehensive deployment guide for Gamo Launchpad. This guide is designed to take you from zero to a fully functional, production-ready deployment using **GitHub Pages** for the frontend and a **Linux VPS** for the backend, connected securely via **Cloudflare Tunnels**.

## 🏗️ Architecture Overview

Before we begin, understand how the system works:

1.  **Frontend (The Website)**: Hosted on **GitHub Pages**. This is what users visit (e.g., `https://gamo.yourdomain.com`). It contains the HTML, CSS, games, and UI logic.
2.  **Backend (The Engine)**: Hosted on a **Linux VPS**. This runs the Node.js server which handles:
    *   **Unblocking (UV Proxy)**: Allows users to browse blocked sites.
    *   **Access Control**: Verifies passwords/codes.
    *   **Discord Bot**: Manages users and generates codes.
    *   **Database**: Stores access codes.
3.  **The Link (Cloudflare Tunnel)**: A secure, encrypted tunnel that connects your VPS to a public domain (e.g., `https://api.yourdomain.com`) without exposing your server's IP address or opening dangerous ports.

---

# Part 1: Prerequisites

You will need the following accounts and tools:

1.  **GitHub Account**: To host the website code.
2.  **Cloudflare Account**: To manage your domain and tunnels.
    *   **Domain**: You must own a domain (e.g., `gamo.com`) and it *must* be connected to Cloudflare (Nameservers pointing to Cloudflare).
3.  **Linux VPS**: A virtual private server.
    *   **Recommended**: DigitalOcean ($4/mo), Linode, Hetzner, or AWS Lightsail.
    *   **OS**: Ubuntu 22.04 LTS (Recommended) or Debian 11/12.
4.  **Supabase Account**: For the database (Free tier is sufficient).
5.  **Discord Account**: To manage the bot.

---

# Part 2: Backend Setup (VPS)

We will start by setting up the "Brain" of the operation on your Linux server.

### Step 2.1: Access Your VPS
Open your terminal (PowerShell on Windows, Terminal on Mac) and SSH into your server:
```bash
ssh root@<your-vps-ip>
```
*   *Note*: If you are asked for a password, type it in (you won't see characters appear).

### Step 2.2: Update System
Always update your server first to ensure security.
```bash
sudo apt update && sudo apt upgrade -y
```

### Step 2.3: Install Essential Tools
We need `git`, `node`, `unzip`, and build tools.
```bash
# Install Git and Unzip
sudo apt install -y git unzip curl build-essential

# Install Node.js (Version 20 LTS)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify Installation
node -v
# Should output v20.x.x
npm -v
# Should output 10.x.x
```

### Step 2.4: Clone Your Repository
You need to get your code onto the server.
*   *Option A*: If your repo is public:
    ```bash
    git clone https://github.com/yourusername/gamo-launchpad.git
    cd gamo-launchpad
    ```
*   *Option B*: If your repo is private, generate a Personal Access Token (PAT) on GitHub and include it in the URL:
    ```bash
    git clone https://<your-token>@github.com/yourusername/gamo-launchpad.git
    cd gamo-launchpad
    ```

### Step 2.5: Configure Environment Variables
The backend needs to know your secrets. We prepared a `.env` file structure for you.

**1. Website/Backend Env:**
```bash
cp .env.example .env
nano .env
```
*   **Paste your Supabase URL and Key**.
*   **SUPABASE_URL**: Found in Supabase Dashboard -> Settings -> API.
*   **SUPABASE_KEY**: Found in Supabase Dashboard -> Settings -> API (use `service_role` key for backend operations if possible, or `anon` if RLS is configured, but `service_role` is safer for server-side bot logic).
*   Press `Ctrl+X`, then `Y`, then `Enter` to save.

**2. Discord Bot Env:**
```bash
cd discord-access-bot
cp .env.example .env
nano .env
```
*   **DISCORD_TOKEN**: From Discord Developer Portal -> Bot -> Copy Token.
*   **CLIENT_ID**: From Discord Developer Portal -> General Information.
*   **SUPABASE_URL / KEY**: Same as above.
*   Press `Ctrl+X`, then `Y`, then `Enter` to save.
```bash
cd ..
```
*(Return to root directory)*

### Step 2.6: Run the Auto-Setup Script
We created `setup.sh` to automate installing dependencies and starting the server using `pm2` (Process Manager 2), which keeps your site online 24/7.

```bash
# Make the script executable
chmod +x setup.sh

# Run it
./setup.sh
```

**What this does:**
1.  Installs all NPM packages for the website.
2.  Installs all NPM packages for the bot.
3.  Installs `pm2` globally.
4.  Starts the Website on port `8080` (Background process `gamo-site`).
5.  Starts the Bot (Background process `gamo-bot`).
6.  Saves the process list so they auto-restart on server reboot.

**Verification:**
Run:
```bash
pm2 list
```
You should see `gamo-site` and `gamo-bot` with status `online` (green).

---

# Part 3: Cloudflare Tunnels (The Network Layer)

Now your backend is running, but it's trapped inside the VPS. We need to expose it securely to the world.

### Step 3.1: Install Cloudflared
Run these commands on your VPS:
```bash
# Download the package
curl -L --output cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb

# Install it
sudo dpkg -i cloudflared.deb
```

### Step 3.2: Authenticate
```bash
cloudflared tunnel login
```
*   This will display a long URL (e.g., `https://discord.com/...`).
*   **Copy this URL** and paste it into your browser on your PC.
*   Select your domain (e.g., `gamo.com`) to authorize the VPS.
*   Once done, the terminal on the VPS will say "Successfully downloaded cert.pem".

### Step 3.3: Create the Tunnel
We will create a tunnel named `gamo-backend`.
```bash
cloudflared tunnel create gamo-backend
```
*   **Save the Tunnel ID**! It will output something like: `Created tunnel gamo-backend with id 12345678-abc-def...`.
*   We will refer to this as `<UUID>`.

### Step 3.4: Route the DNS
Decide on a subdomain for your API. Let's use `api.yourdomain.com` (replace with your actual domain).
```bash
# Syntax: cloudflared tunnel route dns <UUID> <hostname>
cloudflared tunnel route dns <UUID> api.yourdomain.com
```
*   This tells Cloudflare: "When someone visits `api.yourdomain.com`, send the traffic through this tunnel."

### Step 3.5: Run the Tunnel (Persistent)
We don't want to just run the tunnel command because it will stop if we close the terminal. We will use `pm2` to keep it running, just like our backend.

```bash
# Start the tunnel with PM2
# Forward traffic from internet -> tunnel -> localhost:8080 (where gamo-site is running)
pm2 start cloudflared --interpreter none --name "gamo-tunnel" -- tunnel run --url http://localhost:8080 <UUID>

# Save the list
pm2 save
```
*(Replace `<UUID>` with your actual Tunnel ID)*

**Verification:**
*   Run `pm2 list`. You should now see 3 processes: `gamo-site`, `gamo-bot`, and `gamo-tunnel`.
*   Visit `https://api.yourdomain.com/` in your browser. You might see "Cannot GET /" or the Gamo shell page. This means it works!

---

# Part 4: Frontend Deployment (GitHub Pages)

Now the backend is live at `https://api.yourdomain.com`. Let's set up the user-facing website using the free GitHub Pages hosting.

### Step 4.1: Prepare the Code
1.  On your **PC** (Developer machine), navigate to your project folder.
2.  Open `public/backend.js` in your code editor.
3.  **CRITICAL STEP**: Update the `GAMO_BACKEND` variable.
    ```javascript
    // public/backend.js
    self.GAMO_BACKEND = "https://api.yourdomain.com";
    // (Do NOT add a trailing slash like /)
    ```
4.  Save the file.

### Step 4.2: Organize for GitHub Pages
GitHub Pages serves files from the root or `/docs` folder. Our files are in `public`.
*   **Option A (Easiest)**: Push the *contents* of `public/` to the root of a new branch (e.g., `gh-pages` branch).
*   **Option B (Recommended for this repo structure)**:
    1.  Go to your GitHub Repository Settings.
    2.  Go to "Pages" (in the sidebar).
    3.  Under "Build and deployment" -> "Source", choose "GitHub Actions" (Beta) OR "Deploy from a branch".
    4.  If "Deploy from branch": You need to ensure `index.html` is at the root. Since it is currently in `public/`, you have a choice:
        *   **Move everything** in `public/` to the root directory `gamo-launchpad/`.
        *   **OR** use a "Subfolder" deploy strategy (requires GitHub Actions).

**Recommended Fix for "Deploy from Branch":**
1.  Move the contents of `public/` to the root folder on your PC.
    *   `public/index.html` -> `index.html`
    *   `public/assets` -> `assets`
    *   etc.
2.  Commit and Push these changes.
    ```bash
    git add .
    git commit -m "Move frontend to root for GitHub Pages"
    git push
    ```

### Step 4.3: Enable GitHub Pages
1.  Go to Repo Settings -> Pages.
2.  Branch: `main` (or whatever branch you pushed to).
3.  Folder: `/(root)`.
4.  Click **Save**.
5.  Wait 1-2 minutes. GitHub will give you a link: `https://yourname.github.io/gamo-launchpad`.

### Step 4.4: Custom Domain (gamo.yourdomain.com)
You requested `gamo.url.com`. Here is how to link it:

1.  **GitHub Settings**:
    *   Go to **Repo Settings -> Pages**.
    *   In "Custom domain", type: `gamo.yourdomain.com` (replace `yourdomain.com` with your actual domain).
    *   Click **Save**.
    *   *Note*: GitHub will check for DNS records. It might fail initially.

2.  **Cloudflare DNS Setup**:
    *   Go to your **Cloudflare Dashboard** -> Select your domain.
    *   Go to **DNS** -> **Records**.
    *   **Add Record**:
        *   **Type**: `CNAME`
        *   **Name**: `gamo` (This makes `gamo.yourdomain.com`)
        *   **Target**: `yourusername.github.io` (Your GitHub username)
        *   **Proxy Status**: ✅ **Proxied** (Orange Cloud) - This gives you free SSL and DDoS protection.
    *   Click **Save**.

3.  **Verify**:
    *   Go back to GitHub Settings. If "Enforce HTTPS" is available, check it.
    *   Visit `https://gamo.yourdomain.com`. It should load your site!

### Step 4.5: Connect Backend Config
You now have:
*   Frontend: `https://gamo.yourdomain.com`
*   Backend: `https://api.yourdomain.com` (From Part 3)

**Final Check**: Ensure you edited `public/backend.js` in your repo to point to the API:
```javascript
self.GAMO_BACKEND = "https://api.yourdomain.com";
```

---

# Part 5: Discord Bot Setup

If you haven't set up the bot yet:

1.  Go to **[Discord Developer Portal](https://discord.com/developers/applications)**.
2.  Create Application -> "Gamo Bot".
3.  **Bot Tab**:
    *   Click "Add Bot".
    *   **Public Bot**: Uncheck (if you want it private).
    *   **Privileged Gateway Intents**: Check **PRESENCE**, **SERVER MEMBERS**, **MESSAGE CONTENT**. (Important!).
    *   **Reset Token**: Click this to get your `DISCORD_TOKEN` for the `.env` file (Part 2.5).
4.  **OAuth2 Tab -> URL Generator**:
    *   Scopes: `bot`, `applications.commands`.
    *   Bot Permissions: `Administrator` (easiest) or specific permissions (Send Messages, Manage Roles, etc).
    *   Copy the URL and open it to invite the bot to your server.
5.  **Deploy Commands**:
    *   On your VPS, run:
        ```bash
        cd ~/gamo-launchpad/discord-access-bot
        node deploy-commands.js
        ```
    *   This registers the `/admin` and `/code` slash commands.

---

# Part 6: Maintenance & Troubleshooting

### 🔄 Updating the Site
When you make changes to the code:
1.  **Frontend Changes**: Just `git push` to GitHub. GitHub Pages updates automatically.
2.  **Backend Changes**:
    *   SSH into VPS.
    *   `cd gamo-launchpad`
    *   `git pull`
    *   `pm2 restart all`

### 🐛 Troubleshooting Common Issues

**1. "Access Denied" / CORS Errors in Console**
*   **Cause**: The frontend (`github.io`) is trying to talk to backend (`api.yourdomain.com`) but the backend isn't allowing it.
*   **Fix**: We enabled CORS in `index.js`, but verify that `backend.js` on the frontend has the correct `https://api.yourdomain.com` URL (no trailing slash).
*   **Check**: Open Developer Tools (F12) -> Network. Look for red requests.

**2. Bot is Offline**
*   **Check Logs**:
    ```bash
    pm2 logs gamo-bot
    ```
*   **Common Fix**: Check `.env` token, or ensure you ran `npm install` in the bot folder (handled by `setup.sh`).

**3. Tunnel is Down**
*   If `api.yourdomain.com` is unreachable:
    ```bash
    pm2 status gamo-tunnel
    pm2 logs gamo-tunnel
    ```
*   Try restarting: `pm2 restart gamo-tunnel`.

**4. 502 Bad Gateway**
*   **Cause**: Cloudflare Tunnel can't reach your local Node.js server.
*   **Fix**: Ensure `gamo-site` is running on port 8080.
    ```bash
    pm2 status gamo-site
    curl http://localhost:8080
    ```
    If curl works, the app is fine, check the tunnel configuration.

### 🛡️ Security Tips
*   **Cloudflare WAF**: Since you are proxying through Cloudflare, use their WAF (Web Application Firewall) to block countries or suspicious IPs.
*   **Access Rules**: In Cloudflare Zero Trust dashboard, you can add extra authentication layers to your Tunnel if you want it to be *really* private (but this might break the public API access unless configured carefully). Stick to Public Hostname routing for the API.

---

**You are ready for liftoff! 🚀**
