# Cấu hình Google Drive – VIETSALE TAX 0.3.6

## OAuth Client đang sử dụng

Web application Client ID:
`500659672538-bcnaulb37ji1vdrnf4hr6h4fufpgv528.apps.googleusercontent.com`

Ứng dụng dùng Web Client ID với Google Identity Services và scope `drive.file`. Không nhúng Client Secret vào ứng dụng.

## Authorized JavaScript origins

Trong Google Cloud Console → Google Auth Platform → Clients → VIETSALE TAX Web, thêm:

- `http://localhost:4173` (ứng dụng Windows Electron)
- `https://localhost` (origin Capacitor Android; việc đăng nhập còn phụ thuộc chính sách WebView)
- Origin HTTPS của hosting nếu chạy PWA trên website.

Không thêm đường dẫn `/` vào cuối origin. Lưu thay đổi.

## Cách dùng trên Windows

1. Cài dependencies bằng `npm install`.
2. Chạy `npm run start:windows`.
3. Mở Cấu hình phần mềm → Đăng nhập Google.
4. Đăng nhập đúng tài khoản Google đã thêm vào Test users (nếu OAuth consent screen đang ở Testing).
5. Chấp thuận quyền `drive.file`.
6. Bấm Đồng bộ hai chiều. Ứng dụng tạo thư mục `VIETSALE TAX`, file `Current_Data.json` và các file backup có thời gian.

## Lưu ý Android

Ứng dụng hiện gọi Google Identity Services JavaScript trong Capacitor WebView. Google có thể từ chối OAuth trong embedded user-agent/WebView. Nếu Android hiện lỗi embedded user-agent, không thể khắc phục bằng cách đổi Client ID; cần tích hợp native Android OAuth (AppAuth/Google Identity) và deep-link callback dùng Android OAuth Client ID + SHA-1 đã tạo. Chức năng Android OAuth native chưa được xác minh trong gói này.

## Đồng bộ và xung đột

- Mỗi bản ghi trong các nhóm hàng hóa, nhà cung cấp, phiếu nhập, phiếu bán và tồn đầu kỳ được hợp nhất theo `id`.
- Bản ghi có `_syncUpdatedAt` mới hơn được ưu tiên.
- Thao tác xóa được ghi thành tombstone trong `_syncMeta` để xóa được truyền sang thiết bị còn lại.
- Trước khi ghi dữ liệu hợp nhất, app lưu snapshot local thành file backup trên Drive.
- Access token chỉ giữ trong bộ nhớ phiên; khi hết hạn, người dùng đăng nhập lại.

## Kiểm tra trước khi dùng dữ liệu thật

Thử với dữ liệu mẫu trước. Tạo một sản phẩm trên Windows, đồng bộ; sau đó tạo một giao dịch trên thiết bị thứ hai, đồng bộ lại. Thử sửa và xóa một bản ghi ở mỗi thiết bị. Xác minh file backup trên Drive trước khi đưa dữ liệu kinh doanh thật vào sử dụng.
