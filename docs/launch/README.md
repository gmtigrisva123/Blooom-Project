# Trước ngày ra mắt

Tài liệu nội bộ cho người vận hành — **không** nằm trong bộ tư liệu báo chí (chỉ `docs/press/` được đưa lên trang `/bao-chi`).

## 1. Cấu hình phải có

| Biến                                      | Đặt ở đâu | Vì sao                                                                                                 |
| ----------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------ |
| `VITE_CONTACT_EMAIL`                      | lúc build | Địa chỉ liên hệ hiện ở trang Quyền riêng tư, Điều khoản, Giới thiệu. Thiếu thì trỏ về GitHub.          |
| `VITE_PRESS_EMAIL`                        | lúc build | Nút liên hệ ở trang Báo chí. Thiếu thì dùng địa chỉ liên hệ ở trên.                                    |
| `SITE_URL`                                | lúc build | Tên miền chính thức, cho liên kết chuẩn, thẻ chia sẻ và sitemap. Mặc định `blooom-project.vercel.app`. |
| `APP_URL`                                 | máy chủ   | Đúng tên miền công khai (https), để cookie an toàn và chống giả mạo yêu cầu hoạt động.                 |
| `DATABASE_URL`                            | máy chủ   | PostgreSQL thật (Supabase…). Bắt buộc trên Vercel.                                                     |
| `RESEND_API_KEY`, `MAIL_FROM`             | máy chủ   | Gửi email đặt lại mật khẩu. Thiếu thì tính năng “Quên mật khẩu” báo lỗi trên bản thật.                 |
| `FREELMAPI_BASE_URL`, `FREELMAPI_API_KEY` | máy chủ   | Phần AI nhận xét. Cổng freellmapi phải truy cập được từ internet.                                      |

Xem đầy đủ trong `.env.example`.

## 2. Kiểm tra trước khi gửi báo chí

- [ ] Nhờ người có chuyên môn pháp lý đọc lại `/quyen-rieng-tu` và `/dieu-khoan` (nhất là phần chuyển dữ liệu ra nước ngoài và nhà cung cấp AI).
- [ ] Đặt `VITE_CONTACT_EMAIL` / `VITE_PRESS_EMAIL` rồi build lại; mở `/bao-chi` xem nút liên hệ đúng địa chỉ.
- [ ] Dán từng đường dẫn vào [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) và một cuộc trò chuyện Zalo: `/`, `/tho`, `/con-bao-nhieu`, `/bao-chi`. Mỗi đường dẫn phải hiện ảnh và tiêu đề riêng.
- [ ] Tải `/press/blooom-bo-tu-lieu.zip`, mở thử trên Windows và macOS.
- [ ] Thử “Quên mật khẩu” với một email thật; thư phải tới hộp thư chính, không vào thư rác (cấu hình SPF/DKIM cho tên miền gửi trong Resend).
- [ ] Nhờ AI nhận xét một ghi chép trên bản thật; huy hiệu ở góc dưới thanh bên phải là “AI sẵn sàng”.
- [ ] Gửi `sitemap.xml` cho Google Search Console.
- [ ] Chạy Lighthouse (workflow `lighthouse.yml` chạy được bằng tay) trên trang chủ và một công cụ.

Ảnh chia sẻ và ảnh chụp màn hình được vẽ lại bằng `npm run press:assets` (cần `npm run dev` và `npm run dev:ai-stub` đang chạy).

## 3. Lời trích dẫn cho thông cáo — cần người sáng lập viết hoặc duyệt

Thông cáo trong `docs/press/thong-cao-bao-chi.md` cố ý **không** có lời trích dẫn, vì không ai được viết thay lời của người sáng lập. Báo chí thường cần một câu như vậy. Gợi ý khung để tự viết lại bằng giọng của mình, rồi chèn vào sau đoạn mở đầu:

> “[Vì sao làm Blooom — một khoảnh khắc thật đã dẫn tới nó.] [Điều Blooom từ chối làm: quảng cáo, theo dõi, giữ chân người dùng.] [Mong người dùng cảm thấy gì sau một phút.]” — Viet Anh Ho, người làm Blooom.

## 4. Bài đăng mạng xã hội (bản nháp)

**Facebook / Zalo**

> Một ngày bình thường có sáu chỗ hay vấp: bụi mịn buổi sáng, món đồ mua theo phản xạ, cơn căng thẳng giữa chiều, những lần chưa về thăm bố mẹ, đầu óc không chịu tắt lúc khuya, và giấc ngủ không sâu.
>
> Blooom là sáu công cụ nhỏ cho đúng sáu chuyện đó. Mỗi cái trả lời một câu hỏi trong khoảng một phút. Miễn phí, không cần tài khoản, không quảng cáo, không theo dõi — những gì bạn nhập ở lại trong máy bạn.
>
> 🌅 https://blooom-project.vercel.app/

**Threads / X** (một chuỗi)

> 1/ Mình vừa ra mắt Blooom: sáu công cụ nhỏ cho một ngày dễ thở hơn. Không tài khoản, không quảng cáo, không theo dõi. https://blooom-project.vercel.app/
>
> 2/ Giờ nào không khí sạch để cho con ra ngoài? Món này tốn mấy giờ làm? Còn mấy lần gặp bố mẹ? Ngủ lúc nào để dậy khoẻ? Mỗi câu một công cụ, một phút.
>
> 3/ Bầu trời sau trang không phải ảnh — nó được tính bằng vật lý khí quyển ngay trong trình duyệt, đổi giờ khi bạn cuộn. Vậy mà trang chủ vẫn nhẹ hơn một tấm ảnh chụp.

**LinkedIn**

> Hôm nay mình ra mắt Blooom — một ứng dụng web tiếng Việt gồm sáu công cụ nhỏ cho sáu chuyện thường ngày: chất lượng không khí, giá trị thật của đồng tiền, hơi thở, thời gian bên gia đình, suy nghĩ trước khi ngủ và giấc ngủ.
>
> Ba điều mình giữ khi làm: riêng tư là mặc định (không tài khoản, dữ liệu ở lại trong trình duyệt), con số nào cũng có nguồn, và một phút là đủ — không chuỗi ngày, không thông báo đòi quay lại.
>
> Mã nguồn mở theo giấy phép MIT. Rất mong nhận góp ý.
