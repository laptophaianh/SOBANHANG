# VIETSALE TAX 0.2 – Bản PWA thử nghiệm

## Điểm nâng cấp so với MVP 0.1
- Có manifest và service worker để cài như ứng dụng web (PWA) trên Windows/Android.
- Có nút cài ứng dụng khi trình duyệt hỗ trợ.
- Có thể đính kèm một ảnh hoặc PDF tối đa 5 MB vào phiếu nhập; tệp được nhúng trong dữ liệu trình duyệt và đi theo bản sao lưu JSON.
- Giữ các nghiệp vụ đã có: bán hàng, nhập hàng, nhà cung cấp, hàng hóa, tồn đầu kỳ, rà soát hồ sơ, báo cáo CSV và backup/restore.

## Cách chạy
### Thử nhanh trên Windows
Mở `index.html` bằng Chrome hoặc Edge. Chế độ mở trực tiếp vẫn dùng được các chức năng chính và lưu dữ liệu trong bộ nhớ trình duyệt.

### Cài PWA trên Windows/Android
PWA/service worker yêu cầu trang được phục vụ qua HTTPS (hoặc localhost).
1. Đưa toàn bộ thư mục lên hosting HTTPS riêng hoặc máy chủ nội bộ có HTTPS.
2. Mở URL bằng Chrome/Edge.
3. Chọn nút “Cài ứng dụng” nếu trình duyệt hiển thị.
4. Trên Android có thể dùng menu trình duyệt > Install app / Add to Home screen.

## Lưu ý dữ liệu
- Dữ liệu nghiệp vụ lưu trong localStorage của từng trình duyệt/thiết bị; chưa có máy chủ đồng bộ Windows–Android.
- Đính kèm tệp sẽ làm tăng dung lượng dữ liệu. Nên sao lưu JSON định kỳ và tránh tệp quá lớn.
- Không xóa dữ liệu trình duyệt trước khi xuất backup.
- Không dùng chung tài khoản trình duyệt trên máy công cộng.

## Phạm vi pháp lý và giới hạn
Đây là bản PWA quản trị thử nghiệm, không phải phần mềm kế toán/hóa đơn điện tử đã được cơ quan thuế chứng nhận.
- Chưa kết nối nhà cung cấp hóa đơn điện tử, chữ ký số, ngân hàng hoặc cổng thuế.
- Chưa tự động kết luận khoản mua không hóa đơn được tính chi phí được trừ.
- Chưa phát hành bảng kê pháp định hoặc tờ khai thuế.
- “Đã rà soát” chỉ là trạng thái kiểm tra nội bộ.
- Biểu mẫu sổ và bộ quy tắc thuế cần được rà soát pháp lý, cấu hình theo ngành nghề/phương pháp tính thuế và kiểm thử trước khi sử dụng kê khai chính thức.

## Hướng phát triển kế tiếp
1. Cơ sở dữ liệu bền vững (SQLite/IndexedDB) và đồng bộ có xác thực.
2. Quản lý nhiều dòng hàng trên một phiếu, trả hàng, điều chỉnh kho, công nợ.
3. Nhật ký kiểm toán không cho sửa/xóa âm thầm.
4. Bộ quy tắc thuế có phiên bản, căn cứ pháp lý và ngày hiệu lực.
5. Sổ sách, biểu mẫu và báo cáo theo đúng chế độ áp dụng.
6. Tích hợp API hóa đơn điện tử sau khi có tài khoản/nhà cung cấp và tài liệu API.
7. Đóng gói Windows và Android native nếu cần phát hành qua bộ cài.
