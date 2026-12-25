VIETSALE TAX 0.4.0 – BUILD APK ANDROID RIÊNG

1. Upload toàn bộ nội dung thư mục dự án lên GitHub, bao gồm thư mục .github.
2. Vào tab Actions.
3. Chọn workflow: VIETSALE TAX - Build Android APK Only.
4. Nhấn Run workflow.
5. Khi job Build Android APK chạy thành công, tải Artifact: VIETSALE-TAX-Android-APK.
6. Giải nén artifact để lấy app-debug.apk và cài lên điện thoại Android.

Workflow này KHÔNG build Windows EXE. Cấu hình và mã nguồn Windows vẫn được giữ nguyên trong dự án để dùng khi cần.
Mỗi lần push lên nhánh main, workflow cũng tự động build APK.


Version 0.4.1 compile fix: the native Google Drive auth plugin now declares androidx.appcompat:appcompat:1.7.0, required because Capacitor exposes AppCompatActivity in Plugin.getActivity().


Bản 0.4.2: đã chuyển luồng trả kết quả Google Authorization sang AndroidX Activity Result API (Capacitor 7). Sau khi thay mã nguồn, chạy workflow APK-only và kiểm tra đăng nhập Drive trên thiết bị.


VIETSALE TAX 0.4.3 – WINDOWS GOOGLE OAUTH
Windows EXE sử dụng OAuth Client loại Desktop, mở trình duyệt hệ thống và callback loopback 127.0.0.1 + PKCE. Không dùng Web Client ID để đăng nhập Windows EXE. Android vẫn dùng native Google Identity. Để tạo EXE: npm install rồi npm run build:windows trên Windows.

BUILD WINDOWS EXE TRÊN GITHUB ACTIONS
1. Đưa toàn bộ mã nguồn bản 0.4.3 lên nhánh main của repository.
2. Mở GitHub > Actions > VIETSALE TAX - Build Windows EXE > Run workflow.
3. Khi chạy thành công, tải artifact VIETSALE-TAX-Windows-EXE. Artifact gồm bộ cài NSIS và bản portable nếu electron-builder tạo đủ hai mục tiêu.
Workflow Windows riêng, không ảnh hưởng workflow Android APK Only.
\n\n0.4.4: Mobile layout cleanup. For mobile-only changes, run the Android APK-only workflow.\n

0.4.5: Mobile header reserves a 32px minimum top inset plus any reported safe-area inset. Build Android APK only for this mobile UI fix.


VIETSALE TAX 0.4.6 – WINDOWS OAUTH GUARD
Windows EXE bắt buộc dùng OAuth Desktop qua preload/IPC; không fallback sang Web OAuth. Sau khi cập nhật mã nguồn, chạy Actions > VIETSALE TAX - Build Windows EXE > Run workflow và cài EXE mới. Workflow APK-only không cập nhật Windows.
