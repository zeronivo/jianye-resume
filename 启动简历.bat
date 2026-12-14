@echo off
cd /d "%~dp0"
where npm.cmd >nul 2>&1
if not errorlevel 1 goto standard
echo Install Node.js 24 LTS from https://nodejs.org/ first.
goto done
:standard
if not exist node_modules\.bin\vite.cmd (
 call npm.cmd ci
 if errorlevel 1 goto done
)
call npm.cmd start
:done
pause
