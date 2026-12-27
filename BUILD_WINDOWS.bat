@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo [ERROR] Chua cai Node.js LTS. & pause & exit /b 1)
where npm >nul 2>nul || (echo [ERROR] Khong tim thay npm. & pause & exit /b 1)
echo Cai dat dependencies...
call npm install
if errorlevel 1 (echo [ERROR] npm install that bai.& pause & exit /b 1)
echo Tao bo cai dat Windows va ban portable...
call npm run build:windows
if errorlevel 1 (echo [ERROR] Build Windows that bai.& pause & exit /b 1)
echo Build xong. Kiem tra thu muc dist\windows.
pause
