# HASALE AI – Báo cáo khảo sát Giai đoạn 1
Ngày khảo sát: 2026-12-28

## 1. Mốc mã nguồn được kiểm tra

- Repository: `laptophaianh/SOBANHANG`
- Nhánh: `main`
- Commit nền: `2ec7a21f754afee22b69329e12b86efdc3c316b9`
- Phiên bản trong `package.json`: `0.5.0`
- Kết quả: đã đọc cấu trúc repository, mô-đun AI, trang nghiệp vụ chính, service worker, cấu hình Electron/Capacitor và hai workflow build.
- Tài liệu này bổ sung kết quả khảo sát tại commit mới; nội dung khảo sát cũ trong `HASALE_AI_IMPLEMENTATION_PLAN_V1.md` dùng commit cũ hơn nên không còn là mốc hiện trạng.

## 2. Cấu trúc hiện tại – giữ nguyên

- Giao diện và nghiệp vụ chính: `app/www/index.html` (1.733 dòng, khoảng 290 KB).
- AI độc lập: `app/www/ai/hasale-ai.js`, `app/www/ai/hasale-ai.css`.
- Cache PWA: `app/www/sw.js`.
- Windows: Electron, `windows/main.cjs`, `windows/preload.cjs`.
- Android: Capacitor, `capacitor.config.ts`, `android` được đồng bộ/tạo trong quy trình build.
- Cấu hình gói: `package.json`.
- Build: `.github/workflows/build-windows.yml` và `.github/workflows/build.yml`.

Không cần thay đổi framework, đóng gói, application ID, cấu trúc thư mục hoặc chuyển đổi ứng dụng sang kiến trúc mới để tích hợp AI.

## 3. Dữ liệu và điểm tích hợp đã xác định

Trong `app/www/index.html`:

- Dữ liệu nghiệp vụ được nạp từ localStorage với khóa `vietsale_tax_mvp_v1` vào biến `db`.
- Các nhóm dữ liệu hiện có gồm `products`, `suppliers`, `customers`, `purchases`, `sales`, `returns`, `opening`, `purchaseRecords`, `purchaseSchedules` và `settings`.
- Hàm `save()` ghi dữ liệu vào localStorage, cập nhật snapshot và gọi `scheduleDriveSync()`.
- Hàm `stock(pid)` là nguồn tính tồn kho hiện hành: số dư đầu kỳ + nhập - bán + hàng trả được chấp nhận để bán lại.
- Tệp đính kèm có cơ chế IndexedDB riêng.
- Trang AI được điều hướng bằng `go('ai')` và render qua `window.HASALE_AI.render(v)`.
- Mô-đun AI được nạp bằng CSS trong phần head và JavaScript ở cuối trang.
- Trợ lý nổi được khởi tạo độc lập trong mô-đun AI.

Các điểm này là giao diện tích hợp; không thay đổi schema, hàm save, stock hoặc quy trình Drive.

## 4. Đánh giá hiện trạng 5 năng lực AI

### Chat
Giao diện tab Chat có thông báo chờ cấu hình Gateway. Chưa có luồng gửi câu hỏi và nhận phản hồi từ mô hình trực tuyến.

### Analytics
Có thống kê nội bộ cơ bản như tổng doanh thu tháng, số phiếu bán, giá trị trung bình và tháng trước. Chưa có bộ phân tích đầy đủ về giá vốn/lợi nhuận, chi phí, xu hướng và đối chiếu báo cáo.

### Inventory
Đã đọc danh mục sản phẩm và gọi lại `stock(pid)`. Chưa có dự báo nhu cầu, tốc độ bán, điểm đặt hàng hoặc đề xuất nhập dựa trên dữ liệu lịch sử.

### OCR
Mới có giao diện chọn chứng từ ở trạng thái disabled và thông báo chờ Gateway. Chưa có nhận dạng ảnh/PDF hoặc quy trình trả kết quả bản nháp.

### Risk
Có một số kiểm tra nội bộ cơ bản: tồn kho âm, tồn bằng 0 và phiếu bán có tổng âm. Chưa có bộ quy tắc đầy đủ về dữ liệu trùng, chênh lệch giá, công nợ và giải thích cảnh báo.

## 5. Các phát hiện kỹ thuật cần xử lý ở giai đoạn triển khai

1. `window.HASALE_AI_DATA=()=>db` đang trả trực tiếp tham chiếu đến đối tượng dữ liệu `db`. Dù mô-đun hiện tại chỉ đọc, giao diện này chưa phải ranh giới read-only an toàn. Giai đoạn tiếp theo cần thay bằng adapter chỉ đọc, trả bản sao dữ liệu tối thiểu và không cho module AI truy cập đối tượng gốc.
2. `window.HASALE_AI_GATEWAY` hiện chỉ được kiểm tra để hiển thị trạng thái; chưa có client gọi HTTPS, xác thực, timeout, quota hoặc xử lý lỗi Gateway.
3. Mô-đun AI hiện có một số logic tính toán/hiển thị nội bộ nhưng chưa có kiểm thử độc lập được ghi nhận trong repository.
4. Service worker đang cache hai tài nguyên AI. Khi thay đổi module cần cập nhật version cache để tránh thiết bị dùng mã cũ.
5. Floating assistant hiện là lớp giao diện mở nội dung AI; không được coi việc hiển thị cửa sổ nổi là bằng chứng Chat trực tuyến đã hoạt động.

## 6. Tương thích nền tảng và vùng cần bảo vệ

- Windows Electron bật `contextIsolation`, `nodeIntegration: false`, `sandbox: true`. Preload chỉ expose các thao tác Google Drive; không mở rộng bridge này cho AI.
- Windows phục vụ giao diện qua local HTTP loopback. AI Gateway phải là endpoint HTTPS riêng, được gọi qua lớp adapter; không đưa API key vào renderer hoặc preload.
- Capacitor sử dụng `webDir: app/www`, `appId: vn.vietsale.tax`, `allowMixedContent: false`. Giữ nguyên các giá trị này.
- Hai workflow build đang độc lập. Android build chạy khi push; Windows build có bộ lọc đường dẫn. Không chỉnh workflow, OAuth secrets, keystore, signing hoặc Google Drive để tích hợp AI.

## 7. Phạm vi thay đổi tối thiểu đề xuất

Chỉ sau khi chốt báo cáo này mới bắt đầu sửa mã:

- Ưu tiên thêm các tệp module mới trong `app/www/ai/` cho adapter read-only, local intelligence, client Gateway và kiểm tra dữ liệu.
- Chỉ sửa rất nhỏ tại điểm nạp module/điểm mount trong `index.html` khi thực sự cần.
- Không viết lại `index.html`, không đổi cấu trúc `db`, không sửa `save()`, `stock(pid)`, đăng nhập, Google Drive hoặc hai workflow build.
- Gateway và OpenAI chưa có tài khoản/khóa ở thời điểm khảo sát; giữ kết nối trực tuyến ở trạng thái chưa cấu hình. Không tạo khóa giả, không nhúng bí mật vào repository.
- Mọi tính năng ghi dữ liệu (nếu được bổ sung trong tương lai) phải đi qua luồng nghiệp vụ hiện tại và yêu cầu xác nhận rõ ràng.

## 8. Tiêu chí hoàn tất Giai đoạn 1

- [x] Xác định commit nền và nhánh.
- [x] Xác định cấu trúc ứng dụng và các điểm nạp AI.
- [x] Xác định nguồn dữ liệu, hàm tồn kho và cơ chế lưu/đồng bộ cần bảo vệ.
- [x] Đánh giá hiện trạng từng năng lực Chat, Analytics, Inventory, OCR, Risk.
- [x] Xác định các rủi ro tích hợp và phạm vi thay đổi tối thiểu.
- [x] Ghi nhận rằng chưa có Cloudflare/OpenAI credentials; chưa bật AI trực tuyến.
- [ ] Kiểm thử hồi quy chức năng hiện tại: thực hiện trong các giai đoạn có thay đổi mã và trước phát hành.

**Kết luận:** Giai đoạn khảo sát hoàn tất. Chưa thay đổi mã nghiệp vụ hoặc dữ liệu ứng dụng. Đây là checkpoint kỹ thuật để triển khai các mô-đun AI theo từng phần, có thể kiểm tra và quay lui độc lập.
