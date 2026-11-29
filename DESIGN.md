---
version: beta
name: Blooom
description: One day in one scroll. A physically rendered sky that keeps the hour of the page, panes of glass lit by its sun, and editorial type that says one thing at a time.
colors:
  ink-night: '#f6f1e7'
  ink-day: '#0e1222'
  accent-troi: '#8be0ff'
  accent-gia-that: '#ffd166'
  accent-tho: '#7ef0d4'
  accent-con-bao-nhieu: '#ffad8f'
  accent-go-roi: '#c7b6ff'
  accent-dem-nay: '#a9c1ff'
  good: '#6fe3a1'
  fair: '#ffd166'
  poor: '#ffa25c'
  bad: '#ff6b6b'
  worse: '#c38bff'
  worst: '#b0465a'
typography:
  display:
    fontFamily: Fraunces (SOFT 100)
    fontSize: clamp(2.75rem, 1.05rem + 6.6vw, 7.5rem)
    fontWeight: 340
    lineHeight: 1.06
    letterSpacing: -0.04em
  title:
    fontFamily: Fraunces (SOFT 100)
    fontSize: clamp(2rem, 1.2rem + 2.7vw, 3.75rem)
    fontWeight: 360
    lineHeight: 1.1
    letterSpacing: -0.03em
  figure:
    fontFamily: Fraunces (SOFT 100), tabular lining figures
    fontSize: clamp(2rem, 12.5cqi, 3.75rem)
    fontWeight: 380
    lineHeight: 1.1
    letterSpacing: -0.035em
  lead:
    fontFamily: Bricolage Grotesque
    fontSize: clamp(1.125rem, 1.04rem + 0.36vw, 1.375rem)
    fontWeight: 420
    lineHeight: 1.5–1.55
    measure: 60ch at most
  body:
    fontFamily: Bricolage Grotesque
    fontSize: clamp(1rem, 0.97rem + 0.14vw, 1.0625rem)
    fontWeight: 420
    lineHeight: 1.5
  label:
    fontFamily: Bricolage Grotesque
    fontSize: 0.8125rem
    fontWeight: 560
    lineHeight: 1.5
    letterSpacing: 0.08em (uppercase labels only)
space:
  grid: 8px
  steps: 8 16 24 32 40 48 64 80 96 128
rounded:
  input: 12px
  card: 18px
  pane: 28px
  pill: 999px
motion:
  ease-out: cubic-bezier(0.16, 1, 0.3, 1)
  ease-in-out: cubic-bezier(0.65, 0, 0.35, 1)
  spring: linear() fit of a damped spring (stiffness 170, damping 18); bezier fallback
---

# Blooom — hệ thống thiết kế

## Ý tưởng

Trang chủ là **một ngày trong một lần cuộn**. Phía sau mọi thứ là một bầu trời được _tính ra_ chứ không được vẽ: cùng một mô hình vật lý cho ra bình minh, trưa, hoàng hôn, giờ xanh và đêm trăng. Mỗi công cụ nằm ở đúng giờ trong ngày người ta cần nó nhất.

Bốn nguyên tắc:

1. **Nhìn như qua ống kính.** Không có màu trời nào viết cứng, không có hình tròn CSS đóng vai mặt trời. Nếu một thứ trông đẹp mà không giải thích được bằng ánh sáng, nó không được ở lại.
2. **Hiểu trong năm giây.** Mỗi màn hình nói một điều: một câu hỏi, một dòng trả lời, một bản xem trước chạy thật, một nút. Trang chủ có khoảng 500 từ.
3. **Chữ không bao giờ chạm nhau.** Mọi khối mang chữ nằm trong luồng bình thường (lưới hoặc flex). Không có chữ định vị tuyệt đối, nên không có chiều rộng nào làm chữ đè lên nhau.
4. **Nhẹ và riêng tư.** Không tài khoản, không theo dõi, không thư viện nặng.

## Bầu trời (`src/gl/`)

Cảnh là một máy ảnh lỗ kim đặt cách mặt biển chín mét. Ánh sáng được tính tuyến tính theo cảnh cho tới bước tone map cuối cùng.

| Tệp               | Vai trò                                                                                                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sky.frag.glsl`   | Vẽ từng điểm ảnh: khí quyển, mây, biển, mặt trời, trăng, sao, ống kính, film.                                                                                                            |
| `noise.frag.glsl` | Chạy một lần lúc khởi động, nướng nhiễu mây và sóng vào hai texture 512² lặp được.                                                                                                       |
| `atmosphere.js`   | Bản sao thuần JS của mô hình tán xạ. Trả lời những câu hỏi giao diện cần mỗi khung hình: trời sáng bao nhiêu, màu sương trên biển, màu nền trang, gradient dự phòng khi không có WebGL2. |
| `ephemeris.js`    | Độ cao thật (radian) của mặt trời và mặt trăng theo giờ.                                                                                                                                 |
| `camera.js`       | Tiêu cự, góc ngẩng theo vị trí đường chân trời, chiếu và chiếu ngược.                                                                                                                    |
| `look.js`         | Gom lại thành một khung hình: hướng nắng, cường độ còn lại ở mặt đất, phơi sáng, mực chữ.                                                                                                |
| `stage.js`        | “Chỉ đạo sân khấu”: trang chủ và các phòng chỉ đặt **mục tiêu**; mỗi giá trị tự trôi về mục tiêu, nên mọi thay đổi là một cú máy chứ không phải một cú cắt.                              |

Những gì mô hình tính:

- **Khí quyển.** Tán xạ đơn Rayleigh + Mie và hấp thụ ozone trong khí quyển hình cầu, mười bước dọc tia nhìn. Quãng đường tới mặt trời dùng hàm Chapman, nên bóng Trái Đất, dải cam sau hoàng hôn và giờ xanh tự xuất hiện. Ánh sáng tán xạ nhiều lần được xấp xỉ bằng ánh sáng trực tiếp ở cao hơn 16 km, lệch về phía xanh.
- **Bụi.** `haze` tăng mật độ sol khí theo hàm mũ và làm nó hấp thụ xanh nhiều hơn: trời trắng đục dần, mặt trời mờ và đỏ đi, chân trời tan vào sương — đúng cách một buổi sáng AQI cao trông ngoài đời.
- **Mây.** Hai tầng theo phối cảnh trên mặt cầu (altocumulus 4,6 km, cirrus 10,5 km). Mỗi tầng nhận ánh nắng đã đi qua khí quyển tới đúng độ cao của nó, nên mây ti vẫn hồng khi mặt đất đã tối. Có tự đổ bóng, viền sáng tán xạ thuận, và tia sáng xuyên mây.
- **Biển.** Pháp tuyến từ texture sóng ở ba tỉ lệ, phản xạ Fresnel, vệt nắng và vệt trăng theo phân bố độ dốc Cox–Munk, bóng mây trên mặt nước, sương khí quyển về phía chân trời.
- **Mặt trời và trăng.** Đĩa mặt trời tối rìa, bẹt dần vì khúc xạ khi sát chân trời, đỏ lên vì chính khí quyển trước nó. Trăng là một quả cầu được chiếu sáng.
- **Ống kính và film.** Lóa quanh nguồn sáng, tia nhiễu xạ của lá khẩu, ghost phản xạ trong, vignette cos⁴, phơi sáng tự động có độ trễ, tone map ACES, hạt film mạnh hơn về đêm, dither chống banding.

Mực chữ (`inkFor`) được chọn theo **độ sáng thật của khung hình sau lưng khối chữ**, có trễ để không nháy khi ánh sáng ở sát ngưỡng.

## Màu

| Vai trò            | Giá trị                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------- |
| Mực đêm / mực ngày | `#f6f1e7` / `#0e1222`                                                                                         |
| Trời hôm nay       | `#8be0ff`                                                                                                     |
| Giá thật           | `#ffd166`                                                                                                     |
| Thở                | `#7ef0d4`                                                                                                     |
| Còn bao nhiêu lần  | `#ffad8f`                                                                                                     |
| Gỡ rối             | `#c7b6ff`                                                                                                     |
| Đêm nay            | `#a9c1ff`                                                                                                     |
| Mức AQI            | Tốt `#6fe3a1` · Trung bình `#ffd166` · Kém `#ffa25c` · Xấu `#ff6b6b` · Rất xấu `#c38bff` · Nguy hại `#b0465a` |

Màu nhấn chỉ dùng cho thứ bấm được hoặc thứ đang được đo. Không gradient trang trí, không chữ tô gradient. Mỗi vùng khai báo `tone-light` hoặc `tone-dark`; hai lớp này đặt cả biến (`--ink`, `--glass`, `--field`...) lẫn chính `color`. Trên kính sáng ban ngày, chi tiết mảnh dùng màu đậm của công cụ (`--core`) thay cho màu nhạt.

## Chữ

- **Fraunces** bản “soft”: tiêu đề và con số. In nghiêng cho đúng một cụm cần nhấn trong mỗi tiêu đề.
- **Bricolage Grotesque**: giao diện và văn bản.
- Cỡ lớn siết chữ (−0,03 đến −0,04em); văn bản đọc giữ dòng cao 1,5–1,55 và không dài quá 60 ký tự.
- Tiêu đề giữ dòng cao ít nhất 1,06 cùng một chút đệm trên dưới: dấu chồng tiếng Việt (“ễ”, “ộ”) cần chỗ.
- Con số chính trong mỗi tấm kính tính cỡ theo bề rộng **tấm kính** (`cqi`), không theo màn hình, nên luôn vừa khít.
- `fonts.css` tự khai báo `@font-face` với hai phần latin + vietnamese. Ứng dụng chỉ được gắn vào trang sau khi cả hai phần đã nạp, nên không có khung hình phông dự phòng và không xê dịch bố cục.

## Khoảng cách

Lưới 8px: `--sp-1` (8px) tới `--sp-16` (128px). Mỗi chặng thở 128px trên dưới ở màn rộng, 96px ở màn hẹp. Nội dung dừng ở 84rem (chặng) và 96rem (hero), nên màn 2560px không kéo dãn dòng chữ.

## Bề mặt

- **Kính** (`.glass`): nền mờ `blur(24px) saturate(1.6)`, mép trên bắt sáng, mép dưới chìm bóng, hạt nhiễu fractal trộn `soft-light`, và bốn lớp bóng chồng nhau (tiếp xúc, gần, thân, môi trường). Ở mức chất lượng thấp nhất blur tắt và nền đặc hơn.
- **Tấm kính xem trước** (`.pane`): thêm hai lớp do `fx/light.js` điều khiển. Viền sáng là một nêm ánh sáng xoay trong một vành 1px, quay mặt về phía mặt trời (đêm thì mặt trăng); bóng đổ là một tấm mờ trượt về phía ngược lại. Cả hai chỉ đổi `transform` và `opacity`.
- **Vùng đệm sau chữ**: một quầng tối (hoặc sáng) rất mềm sau khối chữ, đủ giữ tương phản khi mây hay quầng nắng trôi tới, không bao giờ thành một cái hộp.
- **Nút chính**: viên thuốc màu nhấn, chữ tối, nhún lò xo khi bấm.

## Chuyển động

- Một vòng khung hình (`engine/ticker.js`), thứ tự cố định: cuộn → cảnh → bầu trời → ánh sáng trên kính.
- Chỉ `transform` và `opacity`. Hình học được đo khi kích thước đổi; mỗi khung hình chỉ là phép tính.
- **Hero** ghim trong 70% chiều cao màn hình (khi màn đủ rộng và cao); trong lúc đó cuộn chỉ nâng mặt trời.
- **Chặng** nằm trong luồng bình thường, không ghim. Giờ của bầu trời không trôi đều: nó lướt nhanh từ giờ của chặng trước, “dừng” quanh giờ của chặng này suốt đoạn giữa (`dwell` trong `landing/director.js`), rồi lướt tiếp.
- Lần đầu một chặng vào màn hình, chữ và tấm kính nổi lên theo đường cong lò xo, lệch nhau 70ms. Tấm kính trôi chậm hơn chữ một chút khi cuộn.
- `prefers-reduced-motion`: không cuộn mượt, mọi thứ hiện sẵn ở vị trí cuối, mây và sóng đứng yên (trời vẫn đổi theo vị trí cuộn).

## Bố cục

- **Hero**: tiêu đề, một câu, hai lối đi; dưới cùng là dải sáu mốc giờ — tên sáu công cụ và câu hỏi mỗi cái trả lời. Đó là toàn bộ sản phẩm trong một cái nhìn.
- **Chặng**: lưới 12 cột, chữ 5 cột, tấm kính 5 cột, hai cột giữa để trống cho mặt trời. Chữ và kính đổi bên ở mỗi chặng.
- Dưới 1000px: một cột, chữ trước, kính sau; mặt trời và trăng dời về mép phải.
- **Kết**: mục lục sáu công cụ dạng bảng, rồi colophon (quyền riêng tư, tải/xoá dữ liệu, ghi công).

## Viết chữ

Tiếng Việt có dấu, giọng nói chuyện. Tiêu đề chặng là một câu hỏi người dùng tự hỏi; dòng bên dưới không quá 14 từ. Không con số bịa: mọi số trong các tấm kính do chính các hàm trong `src/logic/` tính từ dữ liệu mẫu ở `landing/samples.js`, và tấm kính ghi rõ đó là ví dụ.
