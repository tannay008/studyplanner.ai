@echo off
echo ========================================================
echo   StudyFlow - Automatic Server Launcher
echo ========================================================
echo.

if not exist node_modules (
    echo Installing root automation dependencies...
    call npm install
)

if not exist "backend\node_modules" (
    echo Installing backend dependencies...
    cd backend
    call npm install
    cd ..
)

if not exist "frontend\node_modules" (
    echo Installing frontend dependencies...
    cd frontend
    call npm install
    cd ..
)

echo.
echo Launching StudyFlow Central Hub...
echo.

node clean_start.js
