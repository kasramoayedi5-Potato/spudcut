@echo off
cd /d "%~dp0"
start "Local server (close this window to stop)" powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
timeout /t 2 /nobreak >nul
start "" "http://localhost:8080/"
