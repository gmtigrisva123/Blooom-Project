# Chính sách bảo mật

## Phạm vi

Blooom có hai phần, với hai cách giữ dữ liệu khác nhau.

### Sáu công cụ (trang chủ)

Chạy hoàn toàn trong trình duyệt. Không tài khoản, không dịch vụ phân tích. Dữ liệu người dùng (người thân, suy nghĩ đã trút, đồ uống trong ngày, gói đăng ký...) nằm trong `localStorage` của chính trình duyệt đó, dưới tiền tố `blooom:`.

Kết nối mạng duy nhất ngoài việc tải trang là của khí cụ **Trời hôm nay**: nó gửi vĩ độ và kinh độ (làm tròn ba chữ số) tới `api.open-meteo.com`, `air-quality-api.open-meteo.com` và — khi bạn tìm địa điểm — từ khoá tìm kiếm tới `geocoding-api.open-meteo.com`. Không gửi kèm tên, email hay mã định danh nào.

### Không gian làm việc (`/app`)

Có tài khoản và có máy chủ. Những gì rời khỏi trình duyệt:

| Dữ liệu                                                   | Đi đâu                                                                                                                                   |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Tên, email, mật khẩu                                      | Máy chủ Blooom. Mật khẩu chỉ được lưu dưới dạng băm scrypt (N=2¹⁵, r=8, p=3) kèm muối riêng.                                             |
| Ghi chép, việc cần làm, bản lưu trước khi sửa             | Cơ sở dữ liệu của máy chủ, gắn với tài khoản.                                                                                            |
| Tiêu đề và nội dung **một** ghi chép, khi bấm nhận xét    | Gateway `freellmapi` do người vận hành cấu hình, rồi tới một nhà cung cấp AI mà gateway chọn. Không gửi kèm tên, email hay mã tài khoản. |
| Tên model, số token, thời gian, mã lỗi của mỗi lần gọi AI | Bảng `usage_logs` của máy chủ (không chứa nội dung ghi chép).                                                                            |
| Email, tên và liên kết đặt lại, khi bấm "Quên mật khẩu"   | Resend (resend.com), dịch vụ gửi thư do người vận hành cấu hình, để gửi thư tới chính email đó.                                          |

Người vận hành một bản Blooom cần biết: nhà cung cấp AI nào thực sự nhận nội dung là do cấu hình `freellmapi` của họ quyết định, và điều khoản của từng tầng miễn phí có thể cho phép dùng dữ liệu để huấn luyện.

Các lớp bảo vệ đang có:

- **Phiên đăng nhập**: mã ngẫu nhiên 256 bit trong cookie `HttpOnly`, `SameSite=Lax`, và `Secure` + tiền tố `__Host-` khi chạy trên HTTPS. Cơ sở dữ liệu chỉ lưu SHA-256 của mã. Đổi mật khẩu sẽ đăng xuất mọi thiết bị khác.
- **Chống giả mạo yêu cầu (CSRF)**: mọi yêu cầu thay đổi dữ liệu phải có `Origin` trùng với chính trang; `Sec-Fetch-Site: cross-site` bị từ chối.
- **Phân quyền**: mọi truy vấn đều ràng theo chủ sở hữu không gian. Dữ liệu của người khác trả về `404`, không phải `403`, để không lộ là nó tồn tại.
- **Giới hạn tần suất** (lưu trong cơ sở dữ liệu): đăng nhập sai theo email và theo IP, đăng ký theo IP, số lượt nhận xét mỗi giờ theo tài khoản.
- **Quên mật khẩu**: liên kết đặt lại mang một mã ngẫu nhiên 256 bit; cơ sở dữ liệu chỉ lưu SHA-256 của mã. Liên kết hết hạn sau 30 phút, chỉ dùng được một lần, và mất hiệu lực khi có liên kết mới hơn. Đặt mật khẩu mới sẽ đăng xuất mọi phiên của tài khoản. Trang xin liên kết luôn trả cùng một câu trả lời, sau cùng một khoảng thời gian, dù email có tài khoản hay không, và bị giới hạn theo email lẫn theo IP.
- **Dò email**: đăng nhập trả cùng một lỗi và tốn cùng thời gian dù email có tồn tại hay không. Riêng trang đăng ký có báo "email này đã có tài khoản" — một đánh đổi có chủ ý để người dùng không bị kẹt.
- **Chèn lệnh vào lời nhắc (prompt injection)**: ghi chép được bọc trong thẻ dữ liệu và model được dặn bỏ qua mọi mệnh lệnh bên trong. Đầu ra của model được kiểm tra lại (tiêu chí, khoảng điểm, độ dài, câu trích có thật) và luôn hiển thị dưới dạng văn bản thuần.
- **Rời đi**: tải toàn bộ dữ liệu về một tệp JSON, hoặc xoá tài khoản — xoá theo dây chuyền mọi không gian, ghi chép, nhận xét, việc cần làm, phiên và nhật ký.

- **Chính sách nội dung (CSP)**: mỗi trang mang một `Content-Security-Policy` trong thẻ `<meta>` do bước build viết ra: chỉ chạy script của chính trang (script nội tuyến duy nhất, chọn giao diện sáng/tối của không gian, được cho phép bằng mã băm SHA-256), chỉ kết nối tới chính máy chủ và — riêng trang chủ — ba địa chỉ của Open-Meteo, `object-src 'none'`, `base-uri` và `form-action` giới hạn trong trang. Máy chủ Node và Vercel gửi thêm `frame-ancestors 'none'`, `X-Frame-Options: DENY`, HSTS (khi chạy HTTPS), `Permissions-Policy` (chỉ cho phép định vị, tắt camera, micro, thanh toán, USB), `Cross-Origin-Opener-Policy` và `nosniff`.

Chưa có, và nên biết trước khi dùng cho dữ liệu nhạy cảm: xác minh email, xác thực hai lớp, và mã hoá nội dung ghi chép khi lưu.

### Những vấn đề đáng quan tâm

- Cross-site scripting (XSS) qua nội dung người dùng nhập hoặc qua câu trả lời của AI. Mọi nội dung đều được render dưới dạng văn bản, không có HTML thô.
- Vượt quyền giữa các tài khoản (đọc hoặc sửa ghi chép, việc cần làm, nhận xét của người khác).
- Bỏ qua phiên đăng nhập, cố định phiên, giả mạo yêu cầu.
- Nội dung tệp lịch `.ics` được tạo từ dữ liệu người dùng (được thoát ký tự theo RFC 5545).
- Lỗ hổng trong các thư viện phụ thuộc.

## Phiên bản được hỗ trợ

| Phiên bản | Được hỗ trợ |
| --------- | ----------- |
| 6.x       | ✅          |
| < 6.0     | ❌          |

## Báo cáo lỗ hổng

**Vui lòng không mở issue công khai cho vấn đề bảo mật.**

Hãy báo cáo riêng tư qua
[GitHub Security Advisories](https://github.com/gmtigrisva123/Blooom-Project/security/advisories/new).

Trong báo cáo, cố gắng nêu:

- Loại lỗ hổng và vị trí trong mã nguồn
- Các bước tái hiện
- Ảnh hưởng có thể xảy ra
- Đề xuất cách khắc phục nếu bạn có

## Thời gian phản hồi

Đây là một dự án do một người duy trì, nên không có cam kết SLA. Dù vậy, mục tiêu là:

- Xác nhận đã nhận báo cáo trong vòng **7 ngày**
- Đánh giá và phản hồi hướng xử lý trong vòng **30 ngày**

## Lưu ý cho người dùng

- Dữ liệu của **sáu công cụ** không được mã hoá và không được sao lưu. Xoá dữ liệu duyệt web là mất hết; dùng nút "Tải dữ liệu" ở cuối trang để giữ một bản. Trên máy dùng chung, người khác mở cùng trình duyệt sẽ thấy dữ liệu đó; nút "Xoá tất cả" xoá sạch.
- Trong **không gian làm việc**, đừng viết vào ghi chép thứ bạn không muốn một dịch vụ AI bên ngoài đọc (mật khẩu, số thẻ, giấy tờ tuỳ thân) nếu bạn định bấm nhận xét ghi chép đó.
- Nhận xét của AI là gợi ý để tham khảo, có thể sai. Các con số sức khoẻ là ước tính phổ thông. Không cái nào thay cho lời khuyên của bác sĩ hay chuyên gia.
