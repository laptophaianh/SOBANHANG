@echo off
setlocal
cd /d "%~dp0"
echo ============================================
echo VIETSALE TAX - PREPARE ANDROID PROJECT
echo ============================================
where node >nul 2>nul || (echo [ERROR] Chua cai Node.js LTS. & pause & exit /b 1)
where npm >nul 2>nul || (echo [ERROR] Khong tim thay npm. & pause & exit /b 1)
echo [1/4] Cai dat dependencies va TypeScript...
call npm install
if errorlevel 1 (echo [ERROR] npm install that bai.& pause & exit /b 1)
call npm install --save-dev typescript
if errorlevel 1 (echo [ERROR] Cai TypeScript that bai.& pause & exit /b 1)
if not exist "android\settings.gradle" if not exist "android\settings.gradle.kts" (
  echo [2/4] Tao Android native project bang Capacitor...
  call npx cap add android
  if errorlevel 1 (echo [ERROR] cap add android that bai.& pause & exit /b 1)
) else (
  echo [2/4] Da co Android project, bo qua cap add.
)
echo [3/4] Dong bo web assets va plugin...
call npx cap sync android
if errorlevel 1 (echo [ERROR] cap sync that bai.& pause & exit /b 1)
echo [4/4] Mo Android Studio...
call npx cap open android
if errorlevel 1 (echo [WARN] Khong tu mo duoc Android Studio. Hay mo thu muc android bang Android Studio.)
echo.
echo Hoan tat buoc chuan bi. Trong Android Studio cho Gradle Sync xong roi Build APK.
pause
