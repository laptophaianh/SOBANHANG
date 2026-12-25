# Hướng dẫn build riêng APK Android – VIETSALE TAX 0.4.0

Workflow hiện tại chỉ build Android APK. Nó không chạy job Windows EXE và không tạo gói phát hành chung.

## Chạy build APK
1. Đưa toàn bộ mã nguồn trong thư mục dự án lên repository GitHub, giữ nguyên thư mục ẩn `.github/workflows/`.
2. Mở repository trên GitHub → **Actions**.
3. Chọn workflow **VIETSALE TAX - Build Android APK Only**.
4. Chọn **Run workflow** → **Run workflow** để chạy thủ công. Ngoài ra, mỗi lần push lên nhánh `main`, GitHub cũng tự chạy build APK.
5. Khi job **Build Android APK** hoàn tất màu xanh, mở trang chạy workflow và kéo xuống **Artifacts**.
6. Tải artifact **VIETSALE-TAX-Android-APK**. Giải nén ZIP tải về để lấy file `app-debug.apk`, sau đó chuyển APK sang điện thoại và cài đặt.

## Lưu ý
- Workflow không chạy build Windows EXE. Cấu hình `build:windows` trong `package.json` và các tệp Windows vẫn được giữ nguyên để có thể build EXE riêng về sau.
- APK hiện là bản debug (`assembleDebug`), phù hợp để cài thử. Phát hành chính thức cần cấu hình ký release bằng keystore do chủ sở hữu tự giữ.
- Nếu build thất bại, mở job **Build Android APK** và gửi phần log màu đỏ cuối cùng để kiểm tra.
- Build xanh chỉ xác nhận quá trình biên dịch thành công; vẫn cần cài và kiểm tra các chức năng thực tế trên điện thoại.
