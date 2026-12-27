@echo off
setlocal EnableExtensions
cd /d "%~dp0"

where node >nul 2>nul || (echo [ERROR] Chua cai Node.js LTS. & pause & exit /b 1)
where npm >nul 2>nul || (echo [ERROR] Khong tim thay npm. & pause & exit /b 1)

set "HASALE_OAUTH_CONFIG=%~dp0windows\google-oauth-config.json"
set "HASALE_CREATED_OAUTH_CONFIG=0"

if not exist "%HASALE_OAUTH_CONFIG%" (
  echo.
  echo HASALE can Client Secret cua DUNG Google OAuth Desktop Client de tu dong lam moi phien Google Drive.
  echo Secret chi duoc tao tam thoi trong luc build va khong duoc commit len Git.
  echo.
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $secret=$env:HASALE_GOOGLE_CLIENT_SECRET; if ([string]::IsNullOrWhiteSpace($secret)) { $secure=Read-Host 'Nhap Google OAuth Desktop Client Secret' -AsSecureString; $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure); try { $secret=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) } }; if ([string]::IsNullOrWhiteSpace($secret)) { Write-Error 'Client Secret khong duoc de trong.'; exit 2 }; $config=@{clientId='500659672538-1nc4ho7oh1i0luvonmq6df3ej9u35810.apps.googleusercontent.com';clientSecret=$secret} | ConvertTo-Json -Compress; [IO.File]::WriteAllText($env:HASALE_OAUTH_CONFIG,$config,[Text.UTF8Encoding]::new($false))"
  if errorlevel 1 (
    echo [ERROR] Khong tao duoc cau hinh OAuth. Khong co thay doi nao voi du lieu hoac refresh token.
    pause
    exit /b 1
  )
  set "HASALE_CREATED_OAUTH_CONFIG=1"
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $c=Get-Content -Raw -LiteralPath $env:HASALE_OAUTH_CONFIG | ConvertFrom-Json; if ($c.clientId -ne '500659672538-1nc4ho7oh1i0luvonmq6df3ej9u35810.apps.googleusercontent.com' -or [string]::IsNullOrWhiteSpace($c.clientSecret)) { throw 'Sai Client ID hoac thieu Client Secret trong windows/google-oauth-config.json' }"
if errorlevel 1 (
  echo [ERROR] Cau hinh OAuth khong dung voi HASALE Windows Desktop Client.
  if "%HASALE_CREATED_OAUTH_CONFIG%"=="1" del "%HASALE_OAUTH_CONFIG%" >nul 2>nul
  pause
  exit /b 1
)

echo.
echo Cai dat dependencies...
call npm install
if errorlevel 1 goto :build_failed

echo.
echo Tao bo cai dat Windows va ban portable...
call npm run build:windows
if errorlevel 1 goto :build_failed

if "%HASALE_CREATED_OAUTH_CONFIG%"=="1" del "%HASALE_OAUTH_CONFIG%" >nul 2>nul
echo.
echo BUILD THANH CONG. Kiem tra thu muc dist\windows.
echo Ban build da duoc dong goi cung cau hinh OAuth Desktop de tu dong lam moi phien Google Drive.
pause
exit /b 0

:build_failed
if "%HASALE_CREATED_OAUTH_CONFIG%"=="1" del "%HASALE_OAUTH_CONFIG%" >nul 2>nul
echo.
echo [ERROR] Build Windows that bai. Xem log phia tren de biet nguyen nhan.
pause
exit /b 1
