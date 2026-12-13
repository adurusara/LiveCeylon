@echo off
cd /d "%~dp0"
echo Public site: http://localhost:3000
echo Publishing desk: http://localhost:3000/admin
node server.mjs
pause
