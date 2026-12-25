# Nhận đăng ký tư vấn qua Google Sheet

1. Mở Google Sheet dùng để nhận đăng ký. Vào **Tiện ích mở rộng → Apps Script** và dán nội dung từ `Code.gs` vào dự án liên kết với bảng tính.
2. Chạy hàm `configureConsultationSheet` một lần và cấp quyền bằng tài khoản có quyền chỉnh sửa bảng. Hàm chuẩn bị tab **Đăng ký tư vấn** và lưu đích ghi. Kiểm tra rằng hàng tiêu đề của tab khớp với `CONSULTATION_HEADERS` nếu tab đã tồn tại.
3. Chọn **Triển khai → Tuỳ chọn triển khai mới → Ứng dụng web**. Đặt chế độ thực thi bằng tài khoản triển khai và cho phép **Bất kỳ ai** truy cập ứng dụng web để khách dùng Zalo có thể gửi biểu mẫu. Quyền truy cập ứng dụng web chỉ áp dụng cho điểm nhận đăng ký.
4. Đặt URL triển khai kết thúc bằng `/exec` vào `VITE_CONSULTATION_WEB_APP_URL` trong `.env`. Chạy lại bản build của mini app để cấu hình có hiệu lực.

Tab **Đăng ký tư vấn** ghi **Thời gian gửi** theo giờ Việt Nam tại lúc máy chủ nhận yêu cầu. Cột **Mã đăng ký** được ẩn để xử lý việc khách bấm gửi lại sau lỗi mạng.

Khi cập nhật biểu mẫu có **Số điện thoại**, lưu `Code.gs` mới. Nếu tab chưa có cột **Số điện thoại**, chạy `configureConsultationSheet` để thêm cột I. Chọn **Triển khai → Quản lý hoạt động triển khai**, chỉnh sửa bản triển khai hiện có và chọn **Phiên bản mới**. Mini App tiếp tục dùng URL `/exec` của bản triển khai đó.
