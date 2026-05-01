
@echo off
setlocal

:: Try to find WiX in standard paths
set "WIX_BIN=%ProgramFiles(x86)%\WiX Toolset v3.11\bin"
if not exist "%WIX_BIN%" set "WIX_BIN=%ProgramFiles%\WiX Toolset v3.11\bin"

:: Fallback if not found (USER might need to edit this)
if not exist "%WIX_BIN%" (
    echo [ERROR] WiX Toolset not found in standard paths.
    echo Please install WiX v3 or v4 and Ensure 'candle.exe' and 'light.exe' are available.
    echo If installed elsewhere, edit this script to set WIX_BIN correctly.
    exit /b 1
)

echo [INFO] Found WiX at: %WIX_BIN%
set PATH=%WIX_BIN%;%PATH%

:: Compilation
echo [INFO] Compiling Bundle...
candle.exe installer\Bundle.wxs -ext WixBalExtension -out installer\Bundle.wixobj
if %errorlevel% neq 0 exit /b %errorlevel%

:: Linking
echo [INFO] Linking Bundle...
light.exe installer\Bundle.wixobj -ext WixBalExtension -out GamoSetup.exe
if %errorlevel% neq 0 exit /b %errorlevel%

echo [SUCCESS] Installer built: GamoSetup.exe
pause
