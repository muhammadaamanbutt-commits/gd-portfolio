@echo off
echo ====================================
echo Aaman Butt Portfolio - Setup Script
echo ====================================
echo.

echo Step 1: Creating directory structure...
if not exist "public\assets" mkdir "public\assets"
if not exist "public\assets\tex" mkdir "public\assets\tex"
echo - Created public/assets/tex directory
echo.

echo Step 2: Copying existing assets to public folder...
xcopy /Y /Q "assets\*.*" "public\assets\" >nul 2>&1
echo - Copied existing assets to public/assets/
echo.

echo Step 3: Checking for Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)
echo - Node.js found
echo.

echo Step 4: Installing dependencies...
echo This may take a few minutes...
call npm install
if %errorlevel% neq 0 (
    echo ERROR: npm install failed!
    pause
    exit /b 1
)
echo - Dependencies installed successfully
echo.

echo ====================================
echo Setup Complete!
echo ====================================
echo.
echo IMPORTANT: You need to add the portrait image manually:
echo 1. Place your portrait image at: public\assets\portrait.webp
echo    (Expected size: 607x1331px, WebP format)
echo.
echo Or use a temporary placeholder:
echo    copy public\assets\1.png public\assets\portrait.webp
echo.
echo To start the development server:
echo    npm run dev
echo.
echo Then open: http://localhost:5173
echo.
pause
