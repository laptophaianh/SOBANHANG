# Sửa lỗi đăng nhập Google trên Android – VIETSALE TAX 0.4.0

## Đã thay đổi trong mã nguồn

- Android không còn gọi Google OAuth Web trong WebView.
- Thêm Capacitor native plugin `GoogleDriveAuth`, dùng Google Identity Services Authorization API với quyền `drive.file`.
- Windows giữ nguyên Web OAuth Client ID.
- Giữ nguyên các hàm đồng bộ hai chiều, sao lưu và dữ liệu ứng dụng.
- Workflow vẫn chỉ build APK, không build EXE.

## Bắt buộc lưu ý về SHA-1 của APK

Google Android OAuth Client kiểm tra đồng thời package `vn.vietsale.tax` và SHA-1 chứng thư ký APK. APK build trên GitHub Actions mặc định dùng debug keystore mới của runner; SHA-1 này có thể khác SHA-1 bạn đã khai báo trong Google Cloud.

Nếu Android OAuth Client đã được tạo bằng SHA-1 của debug keystore trên máy Windows, hãy thêm chính keystore đó vào GitHub Actions Secret:

1. Mở PowerShell trên máy đã tạo SHA-1 Android OAuth.
2. Chạy:

```powershell
$bytes = [IO.File]::ReadAllBytes("$env:USERPROFILE\.android\debug.keystore")
[Convert]::ToBase64String($bytes) | Set-Clipboard
```

3. Vào GitHub repository `SOBANHANG` → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
4. Name: `ANDROID_DEBUG_KEYSTORE_BASE64`.
5. Value: dán chuỗi Base64 vừa sao chép.
6. Chạy lại workflow **VIETSALE TAX - Build Android APK Only**.

Keystore debug mặc định thường dùng alias `androiddebugkey`, mật khẩu `android`. Không tải keystore lên repository công khai và không gửi keystore cho người khác.

Nếu không còn keystore cũ, cần tạo một debug keystore ổn định mới, lấy SHA-1 của nó rồi cập nhật SHA-1 trong Android OAuth Client trên Google Cloud trước khi build. Không cần tạo OAuth Client mới.

## Cách cập nhật mã nguồn và build

1. Giải nén ZIP 0.4.0.
2. Tải toàn bộ nội dung thư mục dự án lên repository `SOBANHANG`, ghi đè mã nguồn cũ.
3. Nếu cần giữ đúng SHA-1 cũ, cấu hình secret như phần trên.
4. Chọn **Actions** → **VIETSALE TAX - Build Android APK Only** → **Run workflow**.
5. Khi build thành công, tải Artifact `VIETSALE-TAX-Android-APK`, giải nén APK và cài lên điện thoại.
6. Mở VIETSALE TAX → Cài đặt → Đồng bộ Google Drive → Đăng nhập Google. Android sẽ hiển thị màn hình cấp quyền Google native.

## Trạng thái xác minh

Đã kiểm tra cấu trúc source ZIP, cú pháp JavaScript inline và cú pháp tệp cấu hình workflow ở mức văn bản. Chưa chạy Gradle build trong môi trường này, chưa tạo APK và chưa kiểm thử đăng nhập trên thiết bị thật. Cần hoàn tất GitHub Actions và thử nghiệm thực tế trước khi coi lỗi đã được khắc phục hoàn toàn.
