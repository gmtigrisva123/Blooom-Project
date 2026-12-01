# Nhật ký thay đổi

Mọi thay đổi đáng kể của Blooom được ghi ở đây. Phiên bản theo [SemVer](https://semver.org/lang/vi/).

## 6.1.0 — Tháng 12 năm 2026 · Sẵn sàng ra mắt

### Thêm

- **Trang Giới thiệu** (`/gioi-thieu`): câu chuyện, ba nguyên tắc, nguồn khoa học của từng con số, cách bầu trời được làm ra.
- **Bộ tư liệu báo chí** (`/bao-chi`): thông tin nhanh, đoạn giới thiệu ba độ dài có nút chép, những góc để viết, 9 ảnh chụp độ phân giải cao, logo nền trong suốt, biểu tượng SVG/PNG, màu và chữ thương hiệu, cách viết tên, liên hệ báo chí, tải trọn bộ `.zip` kèm thông cáo báo chí.
- **Chính sách quyền riêng tư** (`/quyen-rieng-tu`) và **Điều khoản sử dụng** (`/dieu-khoan`), viết theo đúng cách Blooom xử lý dữ liệu; mục lục theo dõi vị trí đọc.
- **Trang 404 thật**: máy chủ trả mã 404, trang mở dưới trời đêm với lối về sáu công cụ.
- **Thẻ chia sẻ riêng cho mỗi đường dẫn**: tệp HTML riêng lúc build với tiêu đề, mô tả, liên kết chuẩn, ảnh 1200×630 vẽ bằng bầu trời thật, và dữ liệu có cấu trúc (schema.org). Thêm `sitemap.xml` và `robots.txt` sinh tự động.
- **Quên mật khẩu**: liên kết đặt lại gửi qua email (Resend), hết hạn sau 30 phút, dùng một lần, đăng xuất mọi thiết bị khác khi đặt xong. Trang đăng ký có dòng đồng ý Điều khoản và Chính sách quyền riêng tư.
- `npm run press:assets` vẽ lại toàn bộ ảnh chia sẻ và ảnh cho báo chí.

### Bảo mật

- `Content-Security-Policy` trong mọi trang (script nội tuyến được cho phép bằng mã băm, chỉ kết nối tới chính máy chủ và Open-Meteo).
- `frame-ancestors 'none'`, HSTS, `Permissions-Policy`, `Cross-Origin-Opener-Policy` trên máy chủ Node và Vercel.

### Thay đổi

- GitHub Pages không còn chép `index.html` thành `404.html`; mỗi đường dẫn có tệp riêng.
- `/tho/` chuyển hẳn (301) về `/tho`.

## 6.0.0

Dựng lại Blooom từ đầu: một ngày trong một lần cuộn, bầu trời theo vật lý khí quyển, sáu công cụ, và không gian làm việc có tài khoản với AI nhận xét qua freellmapi.
