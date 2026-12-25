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
