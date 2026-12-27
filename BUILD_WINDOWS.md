# Build Windows - HASALE

## Yêu cầu
- Windows 10/11 64-bit.
- Node.js LTS và npm.
- File JSON OAuth có đúng Client ID Windows của HASALE và trường Client Secret tương ứng.

## Chuẩn bị OAuth JSON
1. Mở [Google Cloud – OAuth Clients](https://console.cloud.google.com/auth/clients).
2. Chọn đúng Google Cloud Project đang dùng cho HASALE.
3. Mở OAuth Client có Client ID:
   `500659672538-1nc4ho7oh1i0luvonmq6df3ej9u35810.apps.googleusercontent.com`.
4. Tải xuống file JSON cấu hình OAuth nếu Google cung cấp nút tải xuống. File JSON chuẩn của Google (có cấu trúc `installed.client_id` và `installed.client_secret`) được HASALE hỗ trợ trực tiếp.
5. Nếu file tải xuống không có Client Secret, tạo/thêm một Client Secret mới cho **chính OAuth Client ID này**, rồi tải lại cấu hình. Không tạo OAuth Client ID khác và không xóa Client cũ.

## Build
1. Giải nén source vào thư mục ngắn, ví dụ `C:\HASALE`.
2. Chạy `BUILD_WINDOWS.bat`.
3. Khi được hỏi đường dẫn JSON, dán đường dẫn đầy đủ tới file JSON vừa tải từ Google Cloud, ví dụ `C:\Users\YourName\Downloads\client_secret_....json`.
4. Script xác minh Client ID và Secret, chuyển JSON sang cấu trúc nội bộ của HASALE, rồi chạy `npm install` và `npm run build:windows`.
5. Nếu không có file JSON, có thể nhấn Enter và nhập Client Secret thủ công (ký tự nhập sẽ được ẩn).
6. File cài đặt NSIS và bản portable được tạo trong `dist\windows`.

**Bảo mật:** Không gửi hoặc commit file JSON/Client Secret lên GitHub. Desktop OAuth là public client nên Secret trong EXE không thể được xem là bí mật tuyệt đối; chỉ dùng đúng credential của ứng dụng HASALE. Script tự xóa file cấu hình tạm do nó tạo sau khi build, không xóa file JSON gốc bạn tải về.

## Google Drive sau khi cập nhật
- Giữ nguyên Windows OAuth Client ID và vị trí lưu refresh token đã mã hóa; không xóa dữ liệu ứng dụng hoặc token cũ.
- Secret phải thuộc đúng Client ID hiện tại. Dùng Client ID khác sẽ không làm mới được refresh token cũ.
- Nếu Google trả về `invalid_grant`, phiên có thể đã bị thu hồi và cần đăng nhập lại một lần. Lỗi thiếu/sai Secret không được tự động xóa refresh token.

## Build bằng GitHub Actions
Workflow Windows sử dụng Repository Secret tên `HASALE_GOOGLE_CLIENT_SECRET`. Secret này phải thuộc đúng Client ID nêu trên. Không đưa giá trị Secret vào log hoặc commit.

## Chạy thử mà không đóng gói
Mở Command Prompt tại thư mục gốc và chạy:

```bat
npm install
npm run start:windows
```

Lưu ý: source không kèm file EXE. EXE cần được tạo trên Windows và kiểm thử trên máy đích.
