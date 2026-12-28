# HASALE AI Gateway

Gateway độc lập cho HASALE Windows/Electron và Android/Capacitor. API Key chỉ được lưu ở Cloudflare Worker Secrets, tuyệt đối không đưa vào APK, EXE, localStorage hay Git.

## API

- GET `/health`: kiểm tra trạng thái cấu hình.
- POST `/v1/chat`: nhận câu hỏi và bản tóm tắt kinh doanh đã giới hạn.
- POST `/v1/insight`: phân tích nâng cao cho Analytics, Inventory và Risk.\n- POST `/v1/ocr`: nhận ảnh/PDF tối đa 5 MB; kết quả luôn là bản nháp cần người dùng kiểm tra.

## Triển khai lần đầu

Yêu cầu: tài khoản Cloudflare, Node.js LTS và ít nhất một API Key OpenAI hoặc Google Gemini (có thể cấu hình cả hai).

1. Cài Wrangler: `npm install --global wrangler`.
2. Đăng nhập: `wrangler login`.
3. Tạo mã truy cập riêng bằng lệnh Node: `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Lưu mã này ở nơi an toàn.
4. Từ thư mục `ai-gateway`, cấu hình `AI_ACCESS_TOKEN` và một hoặc cả hai khóa: `wrangler secret put OPENAI_API_KEY`, `wrangler secret put GEMINI_API_KEY`. Không cần nhập khóa của nhà cung cấp không sử dụng. Nhập từng giá trị tại terminal riêng. Không gửi key/token qua chat hoặc commit.
5. Deploy: `wrangler deploy`.
6. Ghi lại địa chỉ HTTPS dạng `https://hasale-ai-gateway.<account>.workers.dev`.
7. Trong HASALE, mở Trợ lý AI → Chat AI → Cấu hình Gateway, dán địa chỉ HTTPS và mã AI_ACCESS_TOKEN trên thiết bị, lưu rồi bấm Kiểm tra kết nối.

## Bảo vệ và giới hạn

- OpenAI API Key, Gemini API Key và mã truy cập AI_ACCESS_TOKEN chỉ được đọc ở phía Worker. Mã truy cập thiết bị có thể thu hồi bằng cách thay secret AI_ACCESS_TOKEN.
- CORS chỉ cho phép Capacitor localhost và ứng dụng desktop localhost; có thể khai báo thêm origin chính xác bằng Worker secret `ALLOWED_ORIGINS` (danh sách phân cách dấu phẩy).
- Rate-limit binding: tối đa 10 yêu cầu/IP/phút.
- Giới hạn nội dung chat 3.000 ký tự, ngữ cảnh 45 KB, tệp OCR 5 MB, phản hồi token có giới hạn.
- Worker không ghi log nội dung câu hỏi/chứng từ; OpenAI request đặt `store: false`.
- Không đưa dữ liệu tên/số điện thoại khách hàng vào ngữ cảnh Chat. OCR chỉ gửi chứng từ khi người dùng chọn tệp và xác nhận.
- Trước khi công khai cho nhiều thiết bị, nên cấu hình thêm Cloudflare WAF/rate limiting và theo dõi usage/billing.

## Local development

- Sao chép `.dev.vars.example` thành `.dev.vars`, nhập key thật vào file local (không commit).
- Chạy `wrangler dev`.
- Kiểm tra `http://127.0.0.1:8787/health`.

## Lưu ý

Gateway source được chuẩn bị sẵn trong repository nhưng chưa thể deploy nếu chưa có tài khoản Cloudflare và ít nhất một API Key hợp lệ. HASALE vẫn chạy chế độ nội bộ khi chưa cấu hình URL.
\n\n## Chọn nhà cung cấp AI\n\nTrong HASALE → Trợ lý AI → Chat AI, chọn OpenAI hoặc Google Gemini rồi lưu cấu hình. Lựa chọn được lưu riêng trên thiết bị; Chat, phân tích nâng cao và OCR đều dùng nhà cung cấp đã chọn. Kiểm tra kết nối báo rõ nhà cung cấp nào đã có khóa trên Gateway. Có thể đặt model Gemini bằng biến Worker `GEMINI_MODEL` (mặc định `gemini-3.8-flash`). Nếu chưa có Gemini API Key, các chức năng AI nội bộ vẫn hoạt động; yêu cầu trực tuyến sẽ báo thiếu cấu hình. Gemini sử dụng Gemini Developer API `generateContent` với API key lưu phía Worker.\n