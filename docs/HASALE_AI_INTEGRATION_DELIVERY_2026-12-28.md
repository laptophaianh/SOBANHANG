# HASALE AI – Báo cáo tích hợp tổng thể

Ngày: 28/12/2026

## 1. Mốc mã nguồn

- Repository: `laptophaianh/SOBANHANG`
- Branch: `main`
- Commit tích hợp cuối cùng: `0bb4bae3441342602273c9ed4b7b988c40ba7a80`
- Mốc nghiệp vụ gốc trước tích hợp: `2ec7a21f754afee22b69329e12b86efdc3c316b9`

## 2. Phạm vi đã tích hợp

### AI nội bộ
- Analytics: doanh thu ròng tháng này/tháng trước, số phiếu, giá trị trung bình, doanh thu 30 ngày, ước tính lợi nhuận gộp.
- Inventory: tốc độ bán 30 ngày, số ngày tồn dự kiến, đề xuất lượng nhập tham khảo để duy trì 14 ngày bán.
- Risk: tồn âm/hết hàng/sắp hết, giá vốn tham chiếu cao hơn giá bán, trùng mã phiếu, tổng tiền không khớp chi tiết, mã sản phẩm không còn trong danh mục, số điện thoại khách trùng.
- Chat nội bộ theo các chủ đề doanh thu, tồn kho, lợi nhuận và cảnh báo.

### AI trực tuyến – đã có mã tích hợp, chờ cấu hình dịch vụ
- Chat: OpenAI Responses API qua Cloudflare Worker.
- OCR: ảnh/PDF tối đa 5 MB; kết quả trả về bản nháp và bắt buộc người dùng kiểm tra.
- Ngữ cảnh chat chỉ gửi số liệu tổng hợp và danh mục sản phẩm giới hạn; không gửi tên cửa hàng, tên/số điện thoại khách hàng.
- Mỗi lần gửi chat hoặc chứng từ đều có xác nhận riêng của người dùng.
- API Key nằm trong Cloudflare Worker Secret; thiết bị chỉ lưu URL Gateway và mã truy cập Gateway có thể thu hồi.

## 3. Tệp bổ sung và điểm tích hợp

- `app/www/ai/hasale-ai-core.js`: thuật toán nội bộ chỉ đọc.
- `app/www/ai/hasale-ai-client.js`: client HTTPS, timeout, cấu hình URL và mã truy cập.
- `app/www/ai/hasale-ai-app.js`: giao diện sáu tab cho AI.
- `app/www/ai/hasale-ai-full.css`: giao diện responsive.
- `ai-gateway/src/index.js`: Cloudflare Worker cho Chat, phân tích nâng cao và OCR.
- `ai-gateway/wrangler.toml`: cấu hình Worker và rate limit 10 yêu cầu/IP/phút.
- `ai-gateway/test/`: kiểm thử Gateway và AI nội bộ.
- `.github/workflows/ai-validation.yml`: kiểm tra cú pháp và chạy test tự động.

Các thay đổi nhỏ trong `app/www/index.html`: dữ liệu AI được trả về bằng bản sao JSON thay vì tham chiếu trực tiếp đối tượng `db`; thêm các tệp AI bổ sung. `app/www/sw.js` tăng cache version lên `hasale-059`.

## 4. Những phần được giữ nguyên

- Không thay đổi schema dữ liệu hoặc khóa localStorage.
- Không thay đổi hàm `save()`, hàm tồn kho `stock(pid)), hoặc luồng đồng bộ Google Drive.
- Không thay đổi OAuth Google, Electron preload, Capacitor app ID, signing key hay cấu hình đóng gói.
- Không cho AI ghi, sửa hoặc xóa giao dịch.
- Không thay đổi các trang bán hàng, nhập hàng, công nợ, kho hoặc báo cáo nghiệp vụ hiện có.

## 5. Kết quả kiểm thử tự động

Tại commit `c9fd2db9c5a5b24ca9334a6075aabc7f1f66d4c3`:

- Node syntax check cho các module AI trình duyệt: đạt.
- Node syntax check cho Cloudflare Worker: đạt.
- Gateway + local AI tests: 13/13 đạt.
- Các test bao gồm CORS, xác thực token, giới hạn đầu vào, gọi OpenAI giả lập, OCR bản nháp, phân tích tồn kho, trừ trả hàng theo ngày xử lý và không sửa dữ liệu gốc.

Build Android/Windows được chạy riêng trên GitHub Actions. Kết quả cuối cùng và file release cần được kiểm tra theo trạng thái workflow sau khi hoàn tất.

## 6. Điều kiện còn thiếu để bật AI Internet

Chủ dự án chưa có tài khoản Cloudflare và OpenAI API Key tại thời điểm triển khai. Vì vậy:
- Worker đã có mã nguồn và cấu hình nhưng chưa được deploy lên tài khoản Cloudflare.
- OpenAI API Key và AI_ACCESS_TOKEN chưa được cấu hình bằng Worker Secrets.
- HASALE mặc định chạy AI nội bộ; Chat/OCR trực tuyến sẽ báo chưa cấu hình Gateway cho tới khi Worker được deploy và URL/token được nhập trong màn hình AI.

Hướng dẫn triển khai và cấu hình Secrets: `ai-gateway/README.md`.

## 7. Kết luận

Đã tích hợp phần mã ứng dụng và Gateway theo mô hình mô-đun, giữ nguyên cấu trúc và nghiệp vụ hiện hữu. Phần AI nội bộ và kiểm thử tự động có thể sử dụng ngay sau khi cài bản build mới. AI trực tuyến chỉ còn phụ thuộc vào việc chủ dự án tạo hai tài khoản/dịch vụ và cấu hình bí mật; không thể kích hoạt thay mặt người dùng khi chưa có tài khoản hoặc khóa hợp lệ.
\n\n## 8. Bổ sung Google Gemini\n\n- Gateway hỗ trợ song song OpenAI Responses API và Google Gemini Developer API `generateContent` qua cùng endpoint được bảo vệ bằng `AI_ACCESS_TOKEN`.\n- Chat, Analytics, Inventory, Risk và OCR đều nhận `provider` do thiết bị chọn; Gemini OCR gửi ảnh/PDF dạng inline data, kết quả vẫn bắt buộc người dùng kiểm tra.\n- Khóa `GEMINI_API_KEY` chỉ nằm trong Cloudflare Worker Secret; model mặc định `gemini-3.8-flash` có thể đổi bằng `GEMINI_MODEL`.\n- Giao diện Chat AI có lựa chọn OpenAI/Gemini, lưu lựa chọn theo thiết bị. Health check báo trạng thái cấu hình độc lập của hai nhà cung cấp.\n- Kiểm thử Gemini Chat, Gemini OCR và trạng thái cấu hình provider được bổ sung trong `ai-gateway/test/worker.test.js`; cần GitHub Actions xác nhận sau commit.\n- Điều kiện bật trực tuyến: chủ dự án cần Cloudflare account và Gemini API Key từ Google AI Studio; chưa thể deploy hoặc tạo khóa thay người dùng.\n