# Build Windows - VIETSALE TAX

## Yeu cau
- Windows 10/11 64-bit.
- Node.js LTS va npm.

## Build
1. Giai nen source vao thu muc ngan, vi du `C:\VIETSALE_TAX`.
2. Chay `BUILD_WINDOWS.bat`.
3. File cai dat NSIS va ban portable duoc tao trong `dist\windows` neu build thanh cong.

Neu can chay thu ma khong dong goi, mo Command Prompt tai thu muc goc va chay:

```bat
npm install
npm run start:windows
```

Luu y: goi source khong dong kem file EXE. EXE phai duoc tao tren Windows qua quy trinh build nay va can duoc kiem thu tren may dich.
