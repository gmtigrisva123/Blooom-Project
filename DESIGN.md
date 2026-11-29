---
version: alpha
name: Blooom
description: One day in one scroll. A living WebGL sky that keeps the hour of the page, glass instruments that float over it, and type that breathes.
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
  page-night: '#070b1f'
typography:
  display:
    fontFamily: Fraunces (SOFT 100)
    fontSize: clamp(3.1rem, min(8.8vw, 12.6svh), 9.6rem)
    fontWeight: 330
    lineHeight: 0.92
    letterSpacing: -0.045em
  chapter-title:
    fontFamily: Fraunces (SOFT 100)
    fontSize: clamp(2.05rem, 1rem + 2.9vw, 4.3rem)
    fontWeight: 370
    lineHeight: 1.03
    letterSpacing: -0.032em
  room-title:
    fontFamily: Fraunces (SOFT 100)
    fontSize: clamp(3rem, 1.4rem + 6.4vw, 7.6rem)
    fontWeight: 330
    lineHeight: 0.94
  lead:
    fontFamily: Bricolage Grotesque
    fontSize: clamp(1.15rem, 1.06rem + 0.42vw, 1.4rem)
    fontWeight: 420
    lineHeight: 1.5
  body:
    fontFamily: Bricolage Grotesque
    fontSize: clamp(1rem, 0.96rem + 0.18vw, 1.1rem)
    fontWeight: 420
    lineHeight: 1.55
  label:
    fontFamily: Bricolage Grotesque
    fontSize: clamp(0.82rem, 0.79rem + 0.12vw, 0.9rem)
    fontWeight: 560
rounded:
  input: 12px
  card: 18px
  panel: 28px
  pill: 999px
motion:
  ease-out: cubic-bezier(0.16, 1, 0.3, 1)
  ease-in-out: cubic-bezier(0.65, 0, 0.35, 1)
  ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)
---

# Blooom — hệ thống thiết kế

## Ý tưởng

Trang chủ là **một ngày trong một lần cuộn**. Không có nền phẳng: phía sau mọi thứ là một bầu trời WebGL sống, giờ của nó đi theo vị trí cuộn. Mỗi khí cụ nằm ở đúng giờ trong ngày người ta cần nó nhất, và khi mở ra, bầu trời chuyển sang giờ của khí cụ đó.

Ba nguyên tắc:

1. **Bầu trời là nền, chữ là nhân vật.** Màu nền không bao giờ được viết cứng; chữ luôn đi kèm một "tông" (sáng hoặc tối) khớp với bầu trời phía sau.
2. **Mọi chuyển động đều có nghĩa.** Bụi mịn tan khi trời sạch, thẻ giá lật thành giờ làm, quả cầu phồng theo nhịp thở, sợi chỉ rối được gỡ ra. Không có hoạt hình trang trí đơn thuần.
3. **Nhẹ và riêng tư.** Không tài khoản, không theo dõi, không thư viện nặng.

## Bầu trời (`src/gl/`)

- `palette.js` giữ 16 mốc màu trong ngày (thiên đỉnh, giữa trời, chân trời, quầng sáng, lượng sao, lượng mây), viết bằng hex sRGB và trộn trong không gian tuyến tính.
- `stage.js` là "chỉ đạo sân khấu": trang chủ và các phòng chỉ đặt **mục tiêu** (giờ, đường chân trời, quả cầu, bụi, độ lệch mặt trời/trăng); mỗi giá trị tự trôi về mục tiêu với tốc độ riêng, nên mọi thay đổi là một cú máy chứ không phải một cú cắt.
- `sky.frag.glsl` vẽ: gradient, quầng mặt trời và trăng, mây vân (fbm cuộn miền), sao hai lớp kéo dài khi cuộn nhanh, đĩa mặt trời có lõi nóng, trăng đúng pha thật, biển phản chiếu có vệt nắng/vệt trăng lấp lánh, quả cầu thở (fresnel, óng ánh, vòng sóng), ánh sáng theo con trỏ, màn bụi, hạt film.
- Tông chữ (`toneAt`) suy ra từ độ sáng của "giữa trời": trời sáng → mực tối, trời tối → mực sáng.

## Màu

| Vai trò            | Giá trị                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------- |
| Mực đêm / mực ngày | `#f6f1e7` / `#0e1222`                                                                                         |
| Trời hôm nay       | `#8be0ff` — xanh trời                                                                                         |
| Giá thật           | `#ffd166` — vàng                                                                                              |
| Thở                | `#7ef0d4` — ngọc bạc hà                                                                                       |
| Còn bao nhiêu lần  | `#ffad8f` — cam đèn lồng                                                                                      |
| Gỡ rối             | `#c7b6ff` — tím oải hương                                                                                     |
| Đêm nay            | `#a9c1ff` — xanh ánh trăng                                                                                    |
| Mức AQI            | Tốt `#6fe3a1` · Trung bình `#ffd166` · Kém `#ffa25c` · Xấu `#ff6b6b` · Rất xấu `#c38bff` · Nguy hại `#b0465a` |

Mọi màu nhấn đủ sáng để mang chữ `#0e1222` (nút chính luôn là chữ tối trên nền nhấn). Mỗi vùng khai báo `tone-light` hoặc `tone-dark`; hai lớp này đặt cả biến (`--ink`, `--glass`, `--field`...) lẫn chính `color`, nên không thành phần nào cần biết mình đang ở trên trời sáng hay tối.

## Chữ

- **Fraunces** bản "soft" (trục wght + SOFT=100): tiêu đề, số lớn, đồng hồ. In nghiêng cho đúng một cụm chữ cần nhấn trong mỗi tiêu đề.
- **Bricolage Grotesque** (trục wght): giao diện và văn bản.
- `src/styles/fonts.css` tự khai báo `@font-face` chỉ với hai phần latin + vietnamese, tránh việc phần latin-ext (trùng dải dấu tiếng Việt) bị tải thêm.
- Dòng tiêu đề có vùng đệm trên/dưới để mặt nạ chuyển động không bao giờ cắt dấu chồng như "ễ", "ộ".

## Bề mặt

- **Kính** (`.glass`): nền bán trong theo tông, viền sáng 1px, bóng mềm, `backdrop-filter: blur(18px) saturate(1.35)`. Ở mức chất lượng thấp nhất, blur tắt và nền đặc hơn.
- **Panel** trong phòng: bo 28px, đệm co giãn. **Field**: nền `--field`, viền `--line`, viền nhấn khi focus.
- **Nút chính**: viên thuốc màu nhấn, ánh quét khi rê chuột, nhún lò xo khi bấm.

## Chuyển động

- Một vòng khung hình (`engine/ticker.js`), thứ tự cố định: cuộn → cảnh → hạt → bầu trời.
- Cảnh cuộn đo layout chỉ khi kích thước đổi; mỗi khung chỉ là phép tính + ghi `transform`/`opacity`.
- Chặng (`landing/Chapter.jsx`) cao 2,8 màn hình, sân khấu ghim `sticky`; tiến trình cục bộ `l` chạy 0 → 1 trong lúc ghim, chữ vào khi `l` < 0,15 và ra khi `l` > 0,85.
- Đường cong: `ease-out` cho mọi thứ xuất hiện, `ease-in-out` cho chuyển cảnh, `ease-spring` cho phản hồi chạm.
- `prefers-reduced-motion`: không cuộn mượt, vật thể đứng ở tư thế nghỉ, chuyển cảnh còn 1ms, bầu trời đứng yên thời gian (vẫn đổi màu theo vị trí).

## Bố cục

- Lưới 12 cột trên màn rộng; chữ và vật thể đổi bên ở mỗi chặng (phải, trái, phải...) để không bao giờ nằm đè mặt trời hay mặt trăng.
- Dưới 900px: vật thể ở 40% trên của sân khấu, chữ bên dưới; câu "sự thật" phụ ẩn đi; vật thể bị cắt trong khung của nó.
- Màn hình dọc: trăng tự dời lên góc trên bên phải.

## Viết chữ

Tiếng Việt có dấu, giọng nói chuyện, cụ thể bằng con số. Không thuật ngữ chưa giải thích, không con số bịa: mọi số liệu minh hoạ trên trang chủ đều được tính trực tiếp bằng chính các hàm trong `src/logic/`, và mọi nghiên cứu được nhắc tên đều có trích dẫn trong README.
