# VIETSALE TAX 0.3 - Cross-platform source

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
- Có ảnh mặc định VT khi chưa tải logo; hỗ trợ PNG/JPG/WEBP, giới hạn tệp gốc 5 MB và tự thu nhỏ ảnh trước khi lưu.
- Báo cáo quản trị có nút in; bản in có logo, tên thương hiệu, tên hộ kinh doanh, số liệu tổng hợp và khu vực ký tên.

**Lưu ý:** Bản này chưa tích hợp đăng nhập/đồng bộ Google Drive; phần logo được lưu trên từng thiết bị. Muốn dùng cùng một logo trên Windows và Android, tải logo trên mỗi thiết bị hoặc khôi phục cùng một bản sao lưu JSON.
