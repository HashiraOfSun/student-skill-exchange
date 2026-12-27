@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js 24 LTS from https://nodejs.org/ first. & pause & exit /b 1)
node -e "process.exit(Number(process.versions.node.split('.')[0])>=24?0:1)" || (echo Update to Node.js 24.11 or newer. & pause & exit /b 1)
set PORT=4173
echo Open http://127.0.0.1:4173 in your browser. Leave this window open.
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 3; Start-Process 'http://127.0.0.1:4173'"
node server.mjs
pause
