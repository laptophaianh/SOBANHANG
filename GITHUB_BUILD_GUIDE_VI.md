# Hướng dẫn build tự động VIETSALE TAX bằng GitHub

## 1. Tạo repository
1. Đăng nhập GitHub và chọn **New repository**.
2. Đặt tên `VIETSALE-TAX`, chọn **Private** (khuyến nghị).
3. Không cần tạo README, .gitignore hoặc license vì gói nguồn đã có sẵn.
4. Chọn **Create repository**.

## 2. Đưa mã nguồn lên GitHub
1. Tải và giải nén gói `VIETSALE_TAX_0.3.2_TypeScript_Fix.zip`.
2. Mở thư mục `VIETSALE_TAX_0.3_CrossPlatform_Source`.
3. Tải lên toàn bộ NỘI DUNG thư mục này vào repository vừa tạo (bao gồm thư mục ẩn `.github`).
4. Commit lên nhánh `main`.

Có thể dùng GitHub web: **Add file → Upload files**, kéo toàn bộ file/thư mục từ máy tính vào. Nếu giao diện không nhận thư mục ẩn `.github`, tạo thủ công `.github/workflows/build-release.yml` rồi dán nội dung workflow có trong gói.

## 3. Chạy build
- Mở repository → tab **Actions**.
- Chọn workflow **VIETSALE TAX - Build Windows and Android**.
- Chọn **Run workflow** → **Run workflow**.
- Đợi cả ba job Windows, Android và Package all build outputs đều xanh.

## 4. Tải gói cài đặt
Trong lần chạy thành công, mở phần **Artifacts** ở cuối trang workflow run và tải `VIETSALE-TAX-Windows-Android-Package`.
Giải nén ZIP: thư mục `Windows` chứa file cài đặt/portable EXE; thư mục `Android` chứa `app-debug.apk`.

## Bảo mật và giới hạn
- Không gửi mật khẩu GitHub, mã 2FA, Personal Access Token hoặc keystore cho người khác.
- APK debug phù hợp để cài thử; phát hành chính thức cần ký release bằng keystore do chủ sở hữu tự giữ.
- Workflow chỉ biên dịch mã nguồn hiện có. Nó không tự bổ sung backend, đồng bộ đám mây, hóa đơn điện tử, chữ ký số hay kết nối cơ quan thuế.
- Build xanh không thay thế kiểm thử nghiệp vụ trên máy Windows và điện thoại Android thật.
