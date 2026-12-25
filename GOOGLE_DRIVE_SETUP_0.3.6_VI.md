# Cấu hình Google Drive – HASALE 0.3.6

## OAuth Client đang sử dụng

Web application Client ID:
`500659672538-bcnaulb37ji1vdrnf4hr6h4fufpgv528.apps.googleusercontent.com`

Ứng dụng dùng Web Client ID với Google Identity Services và scope `drive.file`. Không nhúng Client Secret vào ứng dụng.

## Authorized JavaScript origins

Trong Google Cloud Console → Google Auth Platform → Clients → HASALE Web, thêm:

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
6. Bấm Đồng bộ hai chiều. Ứng dụng tiếp tục sử dụng thư mục Google Drive cũ `VIETSALE TAX` để bảo toàn dữ liệu, file `Current_Data.json` và các file backup có thời gian.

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


## Bổ sung ở phiên bản 0.4.0 – đăng nhập Google native trên Android

- Windows tiếp tục dùng Web OAuth Client ID và Google Identity Services trong Electron.
- APK Android dùng mô-đun native `GoogleDriveAuth` dựa trên Google Identity Services Authorization API và scope `drive.file`; không mở OAuth bên trong WebView.
- Android OAuth Client trong Google Cloud phải khớp package `vn.vietsale.tax` và SHA-1 của chứng thư ký APK.

### Giữ đúng SHA-1 khi build APK trên GitHub

Nếu Android OAuth Client được tạo bằng SHA-1 của debug keystore trên máy Windows, GitHub Actions phải ký APK debug bằng đúng keystore đó. Trên Windows PowerShell, tạo chuỗi Base64 (không gửi file keystore lên repository công khai):

```powershell
$bytes = [IO.File]::ReadAllBytes("$env:USERPROFILE\.android\debug.keystore")
[Convert]::ToBase64String($bytes) | Set-Clipboard
```

Trong GitHub repository `SOBANHANG`, mở **Settings → Secrets and variables → Actions → New repository secret**. Tên secret: `ANDROID_DEBUG_KEYSTORE_BASE64`; giá trị: chuỗi Base64 vừa sao chép. Keystore debug mặc định Android dùng alias `androiddebugkey` và mật khẩu `android`. Không gửi keystore hoặc mật khẩu cho người khác.

Nếu không thêm secret, GitHub vẫn build được APK, nhưng SHA-1 debug key tự sinh trên runner có thể khác SHA-1 đã khai báo ở Google Cloud và đăng nhập Android sẽ tiếp tục bị từ chối.

Sau khi cài APK mới, vào **Cài đặt → Sao lưu & khôi phục → Đồng bộ Google Drive → Đăng nhập Google**. Lần đầu, Android hiển thị màn hình cấp quyền hệ thống của Google.

**Giới hạn kiểm thử:** mã nguồn được cập nhật theo API native; cần chạy GitHub Actions và thử trên thiết bị Android thật để xác nhận package name, SHA-1, Google Play services và quyền Drive trên tài khoản của bạn.
