@echo off
set "SCRIPT_PATH=%~dp0silent_launch.vbs"
set "STARTUP_FOLDER=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"

echo ========================================================
echo   StudyFlow - Persistence Setup
echo ========================================================
echo.
echo This will make StudyFlow start automatically in the 
echo background when you log in.
echo.

if not exist "%SCRIPT_PATH%" (
    echo [ERROR] silent_launch.vbs not found in this folder.
    pause
    exit /b
)

echo Creating shortcut in Startup folder...
powershell "$s=(New-Object -COM WScript.Shell).CreateShortcut('%STARTUP_FOLDER%\StudyFlowLauncher.lnk');$s.TargetPath='wscript.exe';$s.Arguments='\"%SCRIPT_PATH%\"';$s.WorkingDirectory='%~dp0';$s.Save()"

echo.
echo SUCCESS! StudyFlow will now run in the background 
echo whenever you start your computer.
echo.
echo To start it right now in the background, run:
echo wscript.exe "%SCRIPT_PATH%"
echo.
pause
