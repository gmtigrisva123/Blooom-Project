# Chính sách bảo mật

## Phạm vi

Blooom chạy hoàn toàn trong trình duyệt. Không có máy chủ riêng, không có tài khoản, không có
dịch vụ phân tích. Dữ liệu người dùng (người thân, suy nghĩ đã trút, đồ uống trong ngày, gói
đăng ký...) nằm trong `localStorage` của chính trình duyệt đó, dưới tiền tố `blooom:`.

Kết nối mạng duy nhất ngoài việc tải trang là của khí cụ **Trời hôm nay**: nó gửi vĩ độ và kinh
độ (làm tròn ba chữ số) tới `api.open-meteo.com`, `air-quality-api.open-meteo.com` và — khi bạn
tìm địa điểm — từ khoá tìm kiếm tới `geocoding-api.open-meteo.com`. Không gửi kèm tên, email
hay mã định danh nào.

Những vấn đề vẫn đáng quan tâm:

- Cross-site scripting (XSS) qua nội dung người dùng nhập (tên người thân, suy nghĩ, tên gói
  đăng ký). Mọi nội dung đều được render dưới dạng văn bản, không có HTML thô.
- Nội dung tệp lịch `.ics` được tạo từ dữ liệu người dùng (được thoát ký tự theo RFC 5545).
- Lỗ hổng trong các thư viện phụ thuộc.

## Phiên bản được hỗ trợ

| Phiên bản | Được hỗ trợ |
| --------- | ----------- |
| 5.x       | ✅          |
| < 5.0     | ❌          |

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

- Dữ liệu Blooom **không được mã hoá** và **không được sao lưu**. Xoá dữ liệu duyệt web là mất
  hết; dùng nút "Tải dữ liệu" ở cuối trang để giữ một bản.
- Trên máy dùng chung, người khác mở cùng trình duyệt sẽ thấy dữ liệu của bạn. Nút "Xoá tất cả"
  ở cuối trang xoá sạch mọi thứ Blooom đã lưu.
- Các con số sức khoẻ là ước tính phổ thông, không thay cho lời khuyên của bác sĩ.
