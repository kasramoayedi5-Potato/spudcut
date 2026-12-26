@echo off
setlocal
set "ADB="

rem 1) adb on PATH
where adb >nul 2>&1
if not errorlevel 1 set "ADB=adb"

rem 2) platform-tools folder next to this file
if not defined ADB if exist "%~dp0platform-tools\adb.exe" set "ADB=%~dp0platform-tools\adb.exe"

rem 3) default Android SDK location
if not defined ADB if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" set "ADB=%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe"

rem 4) search drives C: and D: (can take a minute)
if not defined ADB (
  echo adb not found in the usual places. Searching drives C: and D: - this can take a minute...
  for %%D in (C D) do (
    if exist %%D:\ (
      for /f "delims=" %%F in ('dir /s /b "%%D:\adb.exe" 2^>nul') do (
        if not defined ADB set "ADB=%%F"
      )
    )
  )
)

if not defined ADB (
  echo.
  echo adb.exe was not found on this PC.
  echo Download "SDK Platform-Tools for Windows" from Google, extract it,
  echo and put the folder named platform-tools next to this file. Then run this again.
  echo.
  pause
  exit /b 1
)

echo.
echo Using: %ADB%
echo Restarting adb so old tunnels are cleaned...
"%ADB%" kill-server
echo Checking connected phone...
"%ADB%" devices
"%ADB%" reverse tcp:8080 tcp:8080
if errorlevel 1 goto failed
echo.
echo OK. Tunnel is set. Active tunnels:
"%ADB%" reverse --list
echo.
echo Checking that the laptop server answers...
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing http://localhost:8080/ -TimeoutSec 5 | Out-Null; Write-Host 'SERVER OK. Now open Chrome on the phone: http://localhost:8080/' } catch { Write-Host 'SERVER NOT RUNNING. Run start.bat first, keep its black window open, then run this file again.' }"
goto end

:failed
echo.
echo FAILED. Check: USB cable connected, USB debugging ON, and tap Allow on the phone.
echo The list above must show your phone with the word "device" (not unauthorized or offline).

:end
echo.
pause
