@echo off
echo ==========================================
echo      Gamo Launchpad - Git Setup
echo ==========================================
echo.

:: Check for Git
where git >nul 2>nul
if %errorlevel% neq 0 (
    echo [!] Git is not installed. Please install Git for Windows.
    echo     https://git-scm.com/download/win
    pause
    exit /b
)

echo [*] Initializing Git Repository...
if not exist ".git" (
    git init
) else (
    echo [!] .git folder already exists. Skipping init.
)

echo [*] Staging files (ignoring node_modules via .gitignore)...
git add .

echo [*] Committing changes...
git commit -m "Initial Gamo Launchpad Deployment"

echo.
echo ==========================================
echo [SUCCESS] Repository prepared locally!
echo ==========================================
echo.
echo NOW DO THIS:
echo 1. Go to GitHub.com -> Create New Repository (e.g. "gamo-launchpad")
echo 2. Copy the URL (e.g. https://github.com/user/gamo.git)
echo 3. Run these commands manually:
echo.
echo    git remote add origin YOUR_REPO_URL
echo    git branch -M main
echo    git push -u origin main
echo.
pause
