@echo off
setlocal EnableExtensions
cd /d "%~dp0"

where node >nul 2>nul || (echo [ERROR] Chua cai Node.js LTS. & pause & exit /b 1)
where npm >nul 2>nul || (echo [ERROR] Khong tim thay npm. & pause & exit /b 1)

set "HASALE_OAUTH_CONFIG=%~dp0windows\google-oauth-config.json"
set "HASALE_CREATED_OAUTH_CONFIG=0"

if not exist "%HASALE_OAUTH_CONFIG%" set "HASALE_CREATED_OAUTH_CONFIG=1"

echo.
echo Cau hinh Google Drive OAuth cho HASALE.
echo Ban co the dung truc tiep file JSON tai xuong tu Google Cloud Console.
echo File JSON phai thuoc dung OAuth Client ID dang duoc HASALE su dung.
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $expected='500659672538-1nc4ho7oh1i0luvonmq6df3ej9u35810.apps.googleusercontent.com'; $dest=$env:HASALE_OAUTH_CONFIG; if (Test-Path -LiteralPath $dest) { $source=$dest } else { $source=Read-Host 'Duong dan file JSON OAuth Google (Enter neu muon dan Client Secret)' }; $secret=''; $clientId=''; if (-not [string]::IsNullOrWhiteSpace($source)) { if (-not (Test-Path -LiteralPath $source)) { throw 'Khong tim thay file JSON OAuth da chon.' }; $c=Get-Content -Raw -LiteralPath $source | ConvertFrom-Json; $clientId=$c.clientId; if (-not $clientId) { $clientId=$c.client_id }; if (-not $clientId -and $c.installed) { $clientId=$c.installed.client_id }; if (-not $clientId -and $c.web) { $clientId=$c.web.client_id }; $secret=$c.clientSecret; if (-not $secret) { $secret=$c.client_secret }; if (-not $secret -and $c.installed) { $secret=$c.installed.client_secret }; if (-not $secret -and $c.web) { $secret=$c.web.client_secret } } else { $secure=Read-Host 'Nhap Google OAuth Client Secret (ky tu se duoc an)' -AsSecureString; $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure); try { $secret=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }; $clientId=$expected }; if ($clientId -ne $expected) { throw 'OAuth JSON khong dung Client ID cua HASALE Windows. Khong duoc dung secret cua Client khac.' }; if ([string]::IsNullOrWhiteSpace($secret)) { throw 'Khong tim thay client_secret trong file JSON va chua nhap secret.' }; $normalized=@{clientId=$expected;clientSecret=$secret} | ConvertTo-Json -Compress; [IO.File]::WriteAllText($dest,$normalized,[Text.UTF8Encoding]::new($false)); Write-Host 'Da xac minh OAuth Client ID va cau hinh.'"
if errorlevel 1 (
  echo [ERROR] Khong tao duoc cau hinh OAuth. Kiem tra dung file JSON cua OAuth Client HASALE.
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
echo OAuth duoc dong goi cung ung dung; file cau hinh tam da duoc don dep.
pause
exit /b 0

:build_failed
if "%HASALE_CREATED_OAUTH_CONFIG%"=="1" del "%HASALE_OAUTH_CONFIG%" >nul 2>nul
echo.
echo [ERROR] Build Windows that bai. Xem log phia tren de biet nguyen nhan.
pause
exit /b 1
