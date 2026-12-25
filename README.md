# Zalo Mini App – Trung tâm Giáo dục Việt Bắc

Mini App trên Zalo dành cho phụ huynh và học sinh của Trung tâm Giáo dục Việt Bắc. Dựng từ template [ZaUI Uni](https://github.com/Zalo-MiniApp/zaui-uni) (React, TypeScript, Vite, zmp-ui, Tailwind).

## Chức năng

| Chức năng | Dữ liệu đi đâu |
| --- | --- |
| Tra cứu (lịch học, điểm danh, điểm, nhận xét của con) | API Mini App của backend trung tâm `/api/app/v1` (xác thực bằng số điện thoại Zalo) |
| Đăng ký học | Google Apps Script → Google Sheet (`integrations/google-apps-script`) |
| Góp ý / Phản ánh | Google Apps Script → Google Sheet (`integrations/feedback`) |
| Tin tức | REST API WordPress của website, chuyên mục "Tin tức - sự kiện", đọc bài ngay trong Mini App |
| Hotline, Nhắn tin với trung tâm | `openPhone`, `openChat` (Zalo OA) |
| Giới thiệu | Ảnh hồ sơ năng lực trong `src/assets/about` |

## Cấu hình

Sao chép `.env.example` thành `.env` và điền:

- `VITE_PARENT_API_BASE_URL`: địa chỉ backend (ví dụ `https://app.giaoducvietbac.edu.vn`).
- `VITE_CONSULTATION_WEB_APP_URL`, `VITE_CENTER_WEB_APP_URL`: URL `/exec` của hai Apps Script.
- `VITE_CENTER_ZALO_OA_ID`: ID Zalo OA của trung tâm.
- `VITE_CENTER_WEBSITE_URL`: website WordPress lấy tin tức.

Không commit `.env`.

## Chạy và triển khai

```sh
npm install
npm run build        # xuất ra www/
npx zmp deploy       # tải bản build lên Zalo (Testing), rồi gửi duyệt trên trang quản lý Mini App
```

Theo chính sách kiểm duyệt của Zalo, Mini App không được mở liên kết ra ngoài (mục 4.1), và gói tối đa 10MB, mỗi file tối đa 3MB.
