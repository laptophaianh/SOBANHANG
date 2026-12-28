# HASALE AI – Kiến trúc triển khai an toàn (v1)

## 1. Mục tiêu và nguyên tắc

Tích hợp năm năng lực: Chat AI, Analytics, Inventory, OCR và Risk theo mô hình kết hợp xử lý nội bộ + AI trực tuyến.

Nguyên tắc bắt buộc:
- Không viết lại ứng dụng, không di chuyển hoặc đổi định dạng dữ liệu nghiệp vụ.
- Không thay đổi đăng nhập Google, Google Drive, OAuth Client, Android package ID, signing key hoặc quy trình build hiện tại.
- Không đưa API key vào mã nguồn frontend, APK, EXE hoặc Git.
- HASALE tiếp tục là nguồn dữ liệu chính; AI chỉ đọc dữ liệu qua lớp adapter được kiểm soát.
- Không để AI trực tiếp ghi/xóa/sửa giao dịch. Mọi thao tác nghiệp vụ phải đi qua hàm hiện có và có xác nhận rõ ràng của người dùng.
- Có thể tắt toàn bộ AI mà không ảnh hưởng các chức năng bán hàng, nhập hàng, tồn kho và đồng bộ.

## 2. Kết quả khảo sát mã nguồn tại commit f384642ae1e059273bb143e47413b211fc5a9a41

- Repository: laptophaianh/SOBANHANG, nhánh main.
- Giao diện nghiệp vụ chính nằm trong app/www/index.html (HTML/CSS/JavaScript một tệp lớn).
- Dữ liệu nghiệp vụ hiện được nạp từ localStorage qua biến db; hàm save() ghi dữ liệu và gọi scheduleDriveSync().
- Tệp đính kèm có vùng lưu riêng bằng IndexedDB; không được thay đổi cơ chế này trong giai đoạn AI.
- Hàng hóa nằm trong db.products; nhập hàng trong db.purchases; bán hàng trong db.sales; số dư đầu kỳ trong db.opening; trả hàng trong db.returns.
- Hàm stock(pid) hiện tính tồn từ số dư đầu kỳ + nhập - bán + hàng trả được chấp nhận và có thể bán lại. AI Inventory phải đọc kết quả từ cùng quy tắc này, không tạo công thức tồn kho thứ hai.
- Ứng dụng có các workflow build Android và Windows riêng. Các workflow hiện sử dụng secrets cho Android signing và Windows OAuth. Không sửa các workflow/secrets này để tích hợp AI.
- Windows dùng Electron preload/IPC cho Google Drive. Không tái sử dụng hoặc mở rộng bridge Google Drive cho AI; AI cần một endpoint HTTPS riêng.

## 3. Kiến trúc đề xuất

### 3.1 Frontend HASALE
Thêm module AI độc lập, nạp có kiểm soát từ app/www. Module không được tự khởi tạo hoặc sửa db. Các adapter chỉ đọc trả về bản sao dữ liệu tối thiểu cần thiết.

Các giao diện:
- Chat AI
- Phân tích kinh doanh
- Tồn kho thông minh
- Nhận diện chứng từ
- Cảnh báo rủi ro

### 3.2 Local Intelligence
Chạy trong ứng dụng:
- Tính tổng hợp doanh thu/nhập hàng theo khoảng thời gian.
- Tính toán tồn kho bằng quy tắc nghiệp vụ đang có.
- Phát hiện trùng lặp, trường bắt buộc bị thiếu và chênh lệch theo ngưỡng.
- Tiền xử lý OCR cơ bản khi có thư viện phù hợp và đã kiểm thử trên cả hai nền tảng.
- Kiểm tra schema và số học của kết quả AI trước khi hiển thị.

### 3.3 AI Gateway
Dịch vụ HTTPS serverless độc lập, không nằm trong tiến trình Electron và không nhúng bí mật vào ứng dụng:
- Xác thực yêu cầu và kiểm soát quota.
- Chỉ nhận dữ liệu tối thiểu đã được frontend loại bỏ thông tin không cần thiết.
- Gọi OpenAI Responses API.
- Kiểm tra định dạng đầu ra, giới hạn kích thước, thời gian và chi phí.
- Không ghi nội dung nhạy cảm vào log.
- Không cho mô hình tự gọi các thao tác ghi dữ liệu HASALE.
- Hỗ trợ cấu hình tắt dịch vụ và giới hạn sử dụng.

Gateway cần được triển khai trên tài khoản/hạ tầng do chủ sở hữu HASALE kiểm soát; API key được đặt trong secret manager của dịch vụ.

## 4. Phạm vi từng năng lực

### Chat
- Dùng câu hỏi tiếng Việt.
- Chỉ truy vấn dữ liệu qua các hàm đọc được cho phép.
- Trả lời kèm kỳ dữ liệu, phạm vi và ghi chú khi thiếu dữ liệu.
- Không tự suy đoán số liệu.

### Analytics
- Tính toán bằng JavaScript nội bộ.
- AI chỉ diễn giải các chỉ số đã tính.
- Đối chiếu kết quả với báo cáo hiện có trước nghiệm thu.
- Chưa tự thay đổi định nghĩa lợi nhuận/giá vốn nếu chưa xác nhận quy tắc hiện hành.

### Inventory
- Dùng duy nhất hàm stock(pid) và dữ liệu nhập/bán/trả hàng hiện có.
- Dự báo chỉ là khuyến nghị, phải ghi rõ giả định và khoảng thời gian.
- Không tự tạo phiếu nhập hoặc điều chỉnh tồn.

### OCR
- Ảnh được xử lý cục bộ trước nếu có thể.
- Chỉ gửi ảnh lên dịch vụ AI khi người dùng chủ động chọn chức năng và được thông báo.
- Trả kết quả dưới dạng bản nháp; người dùng kiểm tra rồi mới lưu bằng luồng nghiệp vụ hiện tại.
- Không tự khẳng định tính hợp lệ pháp lý của chứng từ.

### Risk
- Quy tắc xác định/trùng lặp/chênh lệch chạy nội bộ.
- AI giải thích cảnh báo, không gán nhãn gian lận hoặc kết luận hành vi vi phạm.
- Mỗi cảnh báo phải có lý do, dữ liệu tham chiếu và mức độ cần kiểm tra.

## 5. Lộ trình triển khai

1. Giai đoạn 0 – Khảo sát và khóa phạm vi: hoàn tất bằng tài liệu này; chưa thay đổi hành vi ứng dụng.
2. Giai đoạn 1 – Tạo module AI độc lập, giao diện Chat và AI Gateway ở trạng thái chưa cấu hình thì hiển thị “Chưa kết nối AI”; kiểm thử không ảnh hưởng app.
3. Giai đoạn 2 – Local Analytics và Inventory read-only; so sánh với báo cáo/tồn kho gốc.
4. Giai đoạn 3 – Kết nối AI Gateway cho Chat và diễn giải phân tích.
5. Giai đoạn 4 – OCR và Risk; mọi kết quả là bản nháp/cảnh báo.
6. Giai đoạn 5 – Kiểm thử hồi quy trên Windows và Android; chỉ phát hành khi đăng nhập, Drive sync, bán hàng, nhập hàng, tồn kho, lịch sử và backup vẫn hoạt động.

## 6. Điều kiện cần trước khi bật AI trực tuyến

- Có endpoint HTTPS của AI Gateway.
- Chủ sở hữu tự cấu hình API key trong secret manager của Gateway.
- Có cấu hình quota/giới hạn chi phí.
- Có chính sách thời gian lưu dữ liệu và thông báo quyền riêng tư.
- Kiểm tra mạng, lỗi timeout, rate limit, phản hồi sai định dạng và chế độ offline.
- Không yêu cầu người dùng cung cấp hoặc commit API key vào GitHub.

## 7. Phạm vi thay đổi ở giai đoạn tiếp theo

Ưu tiên thêm tệp mới (module AI, CSS riêng, cấu hình mẫu và kiểm thử) thay vì chỉnh sửa sâu app/www/index.html. Nếu cần thêm một nút điều hướng hoặc điểm mount, chỉ thực hiện thay đổi nhỏ, có kiểm tra vị trí và không sửa các hàm nghiệp vụ hiện hữu.

Tài liệu này là checkpoint kiến trúc; không tự động bật tính năng AI và không thay đổi dữ liệu người dùng.
