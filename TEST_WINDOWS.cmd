@echo off
cd /d "%~dp0"
node --test src/match.test.ts tests/core.test.mjs
pause
