# Build Windows - HASALE

## Yêu cầu
- Windows 10/11 64-bit.
- Node.js LTS và npm.
- Google OAuth Desktop Client Secret đúng với Client ID được khai báo trong `windows/main.cjs`.

## Build
1. Giải nén source vào thư mục ngắn, ví dụ `C:\HASALE`.
2. Chạy `BUILD_WINDOWS.bat`.
3. Nếu source chưa có cấu hình OAuth cục bộ, script sẽ yêu cầu nhập Client Secret (nhập dạng ẩn, không hiển thị trên màn hình). Có thể đặt biến môi trường `HASALE_GOOGLE_CLIENT_SECRET` trước khi chạy để không cần nhập tương tác.
4. Script kiểm tra Client ID và Client Secret trước khi build. Cấu hình tạm được đặt trong `windows/google-oauth-config.json` để Electron đóng gói vào EXE, sau đó tự xóa khỏi thư mục source.
5. File cài đặt NSIS và bản portable được tạo trong `dist\windows` nếu build thành công.

**Quan trọng:** Phải dùng Client Secret thuộc đúng OAuth Desktop Client ID của HASALE. Không dùng secret của OAuth Web Client hoặc secret của dự án Google Cloud khác. Không commit file `windows/google-oauth-config.json` lên Git.

## Google Drive sau khi cập nhật
- Bản build mới đọc refresh token đã mã hóa hiện có trong thư mục dữ liệu người dùng Windows; không xóa token cũ và không yêu cầu đăng nhập lại nếu refresh token vẫn hợp lệ.
- Nếu chỉ thiếu Client Secret trong bản EXE cũ, build lại đúng cấu hình sẽ khôi phục khả năng tự làm mới Access Token. Dữ liệu cục bộ và tệp refresh token được giữ nguyên.
- Nếu Google trả về `invalid_grant`, khi đó phiên đã bị Google thu hồi/hết hiệu lực và người dùng mới cần đăng nhập lại một lần.

## Build bằng GitHub Actions
Workflow Windows cần GitHub Actions Repository Secret tên `HASALE_GOOGLE_CLIENT_SECRET`, có giá trị là Client Secret của đúng Windows Desktop OAuth Client ID. Workflow sẽ dừng sớm nếu secret này chưa được cấu hình, thay vì tạo EXE thiếu cấu hình Drive.

## Chạy thử mà không đóng gói
Mở Command Prompt tại thư mục gốc và chạy:

```bat
npm install
npm run start:windows
```

Lưu ý: gói source không kèm file EXE. EXE cần được tạo trên Windows và kiểm thử trên máy đích.
