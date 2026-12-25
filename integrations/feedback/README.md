# Apps Script của Mini App: phản ánh và bài viết OA

Một Apps Script, một URL `/exec` (biến `VITE_CENTER_WEB_APP_URL` của Mini App):

- **Gửi phản ánh:** Mini App gửi tới Apps Script, Apps Script ghi vào trang **Phản ánh** của [bảng phản ánh](https://docs.google.com/spreadsheets/d/1R7YnvTHaqIGEXiet3DZ4Q33DS5NZ14Cg2ku4DJEaTfQ/edit).
- **Tin tức và Video ở trang chủ:** Apps Script lấy các bài đang hiện trên Zalo OA của trung tâm, cứ 30 phút một lần. Trung tâm chỉ cần đăng bài trên OA như bình thường.

Trang chủ không bao giờ trống:

- Nếu Zalo lỗi, Apps Script vẫn trả danh sách lấy được lần gần nhất.
- Mỗi điện thoại lưu lại danh sách đã xem, nên mở app là có bài ngay.
- Nếu chưa có bài nào, trang chủ hiện thẻ giới thiệu kèm nút **Xem Zalo OA** và **Đăng ký tư vấn**.

## Cập nhật mã

1. Mở bảng phản ánh, vào **Tiện ích mở rộng → Apps Script**. Dán đè nội dung [Code.gs](./Code.gs) rồi lưu.
2. Chạy **configureFeedback** và cấp các quyền mới: gọi dịch vụ bên ngoài và chạy theo lịch. Hàm này đặt lịch làm mới bài viết 30 phút một lần.
3. Vào **Triển khai → Quản lý hoạt động triển khai**, chỉnh sửa bản hiện có và chọn **Phiên bản mới**. Làm như vậy thì URL `/exec` giữ nguyên.

## Kết nối Zalo OA (làm một lần)

1. Trên [developers.zalo.me](https://developers.zalo.me), mở ứng dụng của trung tâm:
   - Trong mục **Official Account**, liên kết ứng dụng với OA của trung tâm.
   - Đặt **Callback URL** của Official Account là URL `/exec` ở trên.
   - Bật quyền **quản lý bài viết** nếu có mục này.
   - Ghi lại **App ID** và **Khóa bí mật** của ứng dụng.
2. Trong Apps Script, vào **Cài đặt dự án → Thuộc tính tập lệnh** và thêm hai thuộc tính `ZALO_APP_ID`, `ZALO_APP_SECRET`. Không đưa khóa bí mật vào Mini App hay gửi qua chat.
3. Chạy **connectOa**. Mở link hiện trong **Nhật ký thực thi** bằng tài khoản Zalo là quản trị viên OA, rồi bấm **Đồng ý**. Trang báo "Đã kết nối OA" là xong.
4. Kiểm tra: mở URL `/exec` trên trình duyệt. Kết quả phải là JSON có `news` (bài viết) và `videos`. Nếu danh sách trống, xem thuộc tính **OA_LAST_ERROR** trong Thuộc tính tập lệnh.

Sau đó Apps Script tự gia hạn mã truy cập. Nếu sau này thấy **OA_LAST_ERROR** báo lỗi mã truy cập, chạy lại **connectOa**.

## Nút mở OA trong Mini App

Đặt `VITE_CENTER_ZALO_OA_ID` trong `.env` của Mini App, rồi build và deploy lại. Khi có biến này, Mini App hiện nút **Xem tất cả** và **Xem Zalo OA**. ID của OA xem trong trang quản lý OA.
