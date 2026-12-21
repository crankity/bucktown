@echo off
cd /d "%~dp0"
where node >nul 2>&1 || goto missing
if not exist node_modules\electron-updater\package.json (
  call npm ci --ignore-scripts --no-fund --no-audit
  if errorlevel 1 goto failed
)
call npm run setup
if errorlevel 1 goto failed
if not exist node_modules\electron\dist\electron.exe (
  node node_modules\electron\install.js
  if errorlevel 1 goto failed
)
call npm start
if errorlevel 1 goto failed
exit /b 0
:missing
echo Install Node.js 22 or newer with npm from https://nodejs.org/
:failed
pause
exit /b 1