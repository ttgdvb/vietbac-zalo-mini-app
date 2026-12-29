# Apps Script của Mini App: nhận góp ý, phản ánh

Mini App gửi góp ý, phản ánh tới URL `/exec` của Apps Script này (biến `VITE_CENTER_WEB_APP_URL` của Mini App). Apps Script ghi mỗi phản ánh thành một dòng trong trang **Phản ánh** của [bảng phản ánh](https://docs.google.com/spreadsheets/d/1R7YnvTHaqIGEXiet3DZ4Q33DS5NZ14Cg2ku4DJEaTfQ/edit).

Các cột của trang **Phản ánh**:

| A | B | C | D | E |
|---|---|---|---|---|
| Ngày giờ | Học sinh | Cơ sở | Lớp | Nội dung phản ánh |

Cột **Học sinh** ghi họ tên và mã học sinh, ví dụ "Nguyễn Văn A (HS000012)". Phản ánh gửi từ phiên bản Mini App cũ không có tên học sinh, nên ô này để trống.

Phụ huynh bấm gửi lại sau lỗi mạng thì không bị thêm dòng trùng: mã chống trùng nằm trong ghi chú của ô Ngày giờ.

## Cập nhật mã

1. Mở bảng phản ánh, vào **Tiện ích mở rộng → Apps Script**. Dán đè nội dung [Code.gs](./Code.gs) rồi lưu.
2. Chạy **configureFeedback** một lần. Nếu trang Phản ánh còn 4 cột cũ, hàm này tự chèn cột **Học sinh** vào vị trí B, các dòng cũ giữ nguyên.
3. Vào **Triển khai → Quản lý hoạt động triển khai**, chỉnh sửa bản hiện có và chọn **Phiên bản mới**. Làm như vậy thì URL `/exec` giữ nguyên, không phải sửa Mini App.
