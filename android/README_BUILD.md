# Build Android - VIETSALE TAX

## Yeu cau tren Windows
- Node.js LTS va npm.
- Android Studio da cai dat.
- Android SDK, Android SDK Platform va Android Build-Tools duoc cai trong SDK Manager.
- Mo Android Studio it nhat mot lan de hoan tat cai dat SDK va chap nhan license.

## Tao Android project lan dau
1. Giai nen toan bo goi source vao mot thu muc khong dau, vi du `C:\VIETSALE_TAX`.
2. Chay file `PREPARE_ANDROID.bat` o thu muc goc.
3. Script se chay `npm install`, tao Android native project neu chua co, chay Capacitor sync va mo Android Studio.
4. Trong Android Studio, doi Gradle Sync hoan tat. Neu Android Studio yeu cau cai them SDK/Build Tools, chon Install.
5. Chon **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
6. APK debug nam tai `android\app\build\outputs\apk\debug\app-debug.apk`.

## Cap nhat web app ve Android
Moi khi thay doi noi dung trong `app\www`, chay tai thu muc goc:

```bat
npm install
npx cap sync android
```

Sau do mo lai Android Studio va build APK.

## APK release
- Dung Build > Generate Signed Bundle / APK.
- Tao hoac chon keystore rieng do chu so huu quan ly.
- Khong gui keystore hay mat khau len chat, khong commit vao Git.
- Luu backup keystore an toan; mat khoa co the khong cap nhat duoc app da phat hanh.

## Luu y
Goi source nay chua san APK. APK chi duoc tao sau khi chay cac buoc build tren may Windows co Android SDK. Kiem thu cai dat va nghiep vu tren thiet bi that truoc khi phat hanh.
