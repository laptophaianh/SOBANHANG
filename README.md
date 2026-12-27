# HASALE 0.3 - Cross-platform source

Goi 0.3.2 da bo sung TypeScript de tuong thich voi capacitor.config.ts. Goi nay gom web app/PWA hien tai va bo khung dong goi desktop Windows (Electron) + Android (Capacitor).

## Build nhanh tren Windows
- Android: chay `PREPARE_ANDROID.bat`, doi Android Studio/Gradle Sync, sau do Build APK.
- Windows: chay `BUILD_WINDOWS.bat` de tao bo cai dat va ban portable.

Doc them `android/README_BUILD.md` va `BUILD_WINDOWS.md`.

## Trang thai ban giao
- Co: ma nguon web/PWA, cau hinh Electron, cau hinh Capacitor, script ho tro build.
- Chua co san: file EXE/APK; cac file nay can duoc build tren may Windows co moi truong tuong ung.
- Chua duoc xac nhan: kiem thu day du tren nhieu thiet bi, quy trinh nghiep vu thuc te va phat hanh ky so.

Du lieu nghiep vu cua ban web hien tai duoc luu local tren trinh duyet/thiet bi. Hay sao luu truoc khi cap nhat va thu nghiem restore tren ban sao du lieu.

## Cập nhật 0.3.4
- Giao diện sáng phong cách Liquid Glass.
- Thêm thiết lập tên thương hiệu và logo PNG/JPG/WEBP, tối đa 5 MB; có xem trước, thay thế và xóa.
- Logo lưu cùng dữ liệu ứng dụng và tệp sao lưu JSON.
- Google Drive chưa được kích hoạt; cần cấu hình OAuth và kiểm thử riêng trước khi phát hành.


## Cập nhật 0.3.5 – Logo thương hiệu hiển thị trong phần mềm

- Logo thương hiệu hiển thị tại thanh nhận diện đầu trang trên cả giao diện máy tính và điện thoại.
- Logo và tên thương hiệu xuất hiện nổi bật trên bảng điều khiển Tổng quan.
- Logo tải lên trong Cấu hình được lưu trong dữ liệu cục bộ, tồn tại sau khi đóng/mở ứng dụng và đi kèm bản sao lưu/khôi phục JSON.
- Có ảnh mặc định HA khi chưa tải logo; hỗ trợ PNG/JPG/WEBP, giới hạn tệp gốc 5 MB và tự thu nhỏ ảnh trước khi lưu.
- Báo cáo quản trị có nút in; bản in có logo, tên thương hiệu, tên hộ kinh doanh, số liệu tổng hợp và khu vực ký tên.

**Lưu ý:** Bản này chưa tích hợp đăng nhập/đồng bộ Google Drive; phần logo được lưu trên từng thiết bị. Muốn dùng cùng một logo trên Windows và Android, tải logo trên mỗi thiết bị hoặc khôi phục cùng một bản sao lưu JSON.


## Google Drive OAuth & đồng bộ (0.3.6)

- Quyền OAuth: `drive.file` (không yêu cầu quyền đọc toàn bộ Drive).
- Windows EXE từ bản 0.4.3 dùng OAuth Client loại Desktop qua trình duyệt hệ thống, loopback callback và PKCE.
- Web/PWA tiếp tục dùng Web Client ID và Authorized JavaScript origin phù hợp.
- Ứng dụng sử dụng thư mục Google Drive `HASALE` để lưu `Current_Data.json` và các bản sao lưu. Để không mất dữ liệu của người dùng cũ, cơ chế đồng bộ vẫn nhận diện thư mục Drive cũ và hợp nhất dữ liệu sang `HASALE`; thư mục cũ không bị xóa.
- Đồng bộ hợp nhất theo ID từng bản ghi, dùng dấu thời gian cập nhật và tombstone cho thao tác xóa; trước khi ghi dữ liệu hợp nhất, tạo bản backup từ thiết bị.
- Access token chỉ tồn tại trong bộ nhớ phiên; người dùng đăng nhập lại khi hết hạn. Không lưu Client Secret hoặc mật khẩu.

### Cấu hình Google Cloud bắt buộc

Trong OAuth Client loại Web application, khai báo Authorized JavaScript origins:
- `http://localhost:4173` (Windows Electron)
- `https://localhost` (Capacitor Android, nếu WebView cho phép GIS)
- Thêm origin HTTPS thực tế nếu chạy bản web/PWA trên hosting.

Bật Google Drive API và cấu hình OAuth consent screen ở trạng thái phù hợp. Trong giai đoạn Testing, tài khoản Google phải nằm trong Test users. Google Identity Services dạng popup có thể bị chặn trong Android WebView/embedded user-agent. Nếu Android từ chối popup hoặc báo lỗi embedded user-agent, cần thay bằng native Android OAuth (AppAuth/Google Identity) và deep-link callback; phần web GIS không được xem là đã xác minh trên Android chỉ từ việc build APK.

### Kiểm thử đề nghị

1. Mở Cấu hình phần mềm → Đăng nhập Google.
2. Đồng ý quyền `drive.file`; kiểm tra thư mục `HASALE` xuất hiện trên Drive. Nếu đã dùng phiên bản cũ, ứng dụng sẽ tự đọc dữ liệu từ thư mục Drive trước đây và hợp nhất sang thư mục `HASALE`.
3. Thêm bản ghi thử trên Windows, bấm Đồng bộ hai chiều; mở Android cùng tài khoản và đồng bộ.
4. Sửa/xóa bản ghi trên thiết bị còn lại, đồng bộ lại; kiểm tra dữ liệu và thư mục backup.
5. Không xóa dữ liệu cục bộ trước khi kiểm tra backup trên Drive.


## Phiên bản 0.3.7 — Mobile UI

Bản 0.3.7 tinh chỉnh giao diện màn hình nhỏ: thanh điều hướng cuộn ngang một hàng, bảng dữ liệu chuyển sang thẻ thông tin và tăng vùng thao tác cho nút/biểu mẫu. Desktop và cấu trúc dữ liệu được giữ nguyên. Xem `CHANGELOG_0.3.7_VI.txt`.


## GitHub Actions – APK riêng

Workflow `.github/workflows/build.yml` chỉ biên dịch Android APK và tải lên artifact `HASALE-Android-APK`; không chạy build Windows EXE. Cấu hình build EXE vẫn được giữ trong `package.json`. Xem `GITHUB_BUILD_GUIDE_VI.md` để biết cách tải APK.


## HASALE 0.4.8 – Google Drive đa nền tảng

Mã nguồn này bao gồm cả Windows Electron và Android Capacitor. Hai workflow độc lập:
- `HASALE - Build Windows EXE` → artifact `HASALE-Windows-EXE`.
- `HASALE - Build Android APK Only` → artifact `HASALE-Android-APK`.

Windows dùng OAuth Desktop Client ID qua trình duyệt hệ thống và loopback PKCE; Android dùng Google Identity native với SHA-1 keystore cố định. Không dùng Web OAuth fallback trong EXE.


## HASALE 0.4.9 – Tách riêng build Windows EXE và Android APK

- Workflow `HASALE - Build Windows EXE` tạo bộ cài NSIS và bản portable; tự chạy khi thay đổi cấu hình Windows hoặc `package.json`, hoặc có thể chạy thủ công trong GitHub Actions.
- Workflow `HASALE - Build Android APK Only` tiếp tục chỉ tạo APK. Thay đổi giao diện/chức năng mobile không kích hoạt build Windows EXE.
- Windows Electron sử dụng Desktop OAuth Client ID qua trình duyệt hệ thống, loopback `127.0.0.1` và PKCE; không chuyển sang GeneralOAuthLite/Web OAuth.
- Android tiếp tục dùng plugin Google Identity native và kiểm tra SHA-1 keystore trước khi build.
- Build thành công chỉ xác nhận biên dịch và tạo artifact; đăng nhập Google/đồng bộ Drive vẫn cần kiểm tra thực tế trên Windows và điện thoại.
