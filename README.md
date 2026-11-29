<div align="center">

<img src="public/favicon.svg" alt="" width="88" />

# Blooom

**Cho một ngày dễ thở hơn.**

Sáu công cụ nhỏ cho sáu chuyện rất thật của đời sống hôm nay — đặt dọc một ngày, từ bình minh trên biển tới nửa đêm.

[![CI](https://github.com/gmtigrisva123/Blooom-Project/actions/workflows/ci.yml/badge.svg)](https://github.com/gmtigrisva123/Blooom-Project/actions/workflows/ci.yml)
[![Deploy](https://github.com/gmtigrisva123/Blooom-Project/actions/workflows/deploy.yml/badge.svg)](https://github.com/gmtigrisva123/Blooom-Project/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-1f2430.svg)](LICENSE)

[**Mở Blooom**](https://blooom-project.vercel.app/)

<img src="public/og-image.png" alt="Blooom — bầu trời lúc bình minh và sáu công cụ" width="720" />

</div>

---

## Sáu công cụ

Trang chủ là **một ngày trong một lần cuộn**: bầu trời đổi theo giờ khi bạn kéo xuống — mặt trời lên khỏi mặt biển, giữa trưa xanh thẳm, hoàng hôn, rồi đêm có sao và trăng. Mỗi chặng của ngày là một công cụ, hiện ra với một câu hỏi, một dòng trả lời và một bản xem trước **chạy thật** để thử ngay tại chỗ; bấm vào là công cụ mở ra toàn màn hình bằng một vòng sáng loang từ chỗ bạn bấm.

| Giờ   | Công cụ                                  | Giải quyết                                  | Cách làm                                                                                                                                                                      |
| ----- | ---------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 06:30 | **Trời hôm nay** · `/troi`               | Bụi mịn, nắng gắt, mưa bất chợt             | Dự báo PM2.5, nhiệt độ cảm nhận, UV và mưa theo giờ (Open-Meteo) → khung giờ tốt nhất để chạy bộ, mở cửa sổ, phơi đồ, cho bé ra ngoài. Lưu bản gần nhất để mở lại tức thì.    |
| 12:30 | **Giá thật** · `/gia-that`               | Tiêu tiền theo phản xạ, gói đăng ký âm thầm | Quy giá ra giờ làm _thật_ (tính cả giờ kẹt xe và chi phí đi làm), luật 24 giờ có lịch nhắc, soát gói đăng ký, giá trị 10 năm của một thói quen nhỏ.                           |
| 15:00 | **Thở** · `/tho`                         | Căng thẳng giữa ngày                        | Bốn bài thở có hướng dẫn (thở dài sinh lý, thở hộp, 4-7-8, thở cộng hưởng) theo một quả cầu WebGL; âm thanh tổng hợp, rung, giữ màn hình sáng; ghi lại mình nhẹ đi bao nhiêu. |
| 18:00 | **Còn bao nhiêu lần** · `/con-bao-nhieu` | Bố mẹ già đi khi ta bận                     | Số ngày còn gặp người thân theo nhịp về thăm, tính bằng mô hình sống sót theo tuổi thọ người Việt; thử “về thêm một chuyến”, tạo lịch gọi điện hằng tuần (.ics).              |
| 22:30 | **Gỡ rối** · `/go-roi`                   | Đầu óc không chịu tắt trước khi ngủ         | Trút hết ra → gỡ từng suy nghĩ: biến thành bước nhỏ cho ngày mai, hẹn “giờ lo” ban ngày, hoặc buông — và nhìn chữ tan thành bụi sao.                                          |
| 23:30 | **Đêm nay** · `/dem-nay`                 | Ngủ đủ mà dậy vẫn mệt                       | Đường caffeine trong người suốt ngày (có cả cà phê phin robusta), ly cuối nên uống trước mấy giờ, giờ ngủ/giờ dậy khớp chu kỳ 90 phút, nhắc đi ngủ (.ics).                    |

Không tài khoản, không quảng cáo, không theo dõi. Mọi thứ bạn nhập nằm trong `localStorage` của trình duyệt; công cụ Trời hôm nay chỉ gửi **toạ độ** tới Open-Meteo. Dữ liệu tải về được (JSON) hoặc xoá sạch ngay ở cuối trang.

### Các con số đứng trên đâu

- **Không khí:** mốc AQI PM2.5 theo bản sửa đổi 2024 của US EPA, nhãn theo cách gọi VN_AQI (Tốt → Nguy hại). Dự báo là mô hình CAMS (Copernicus), không phải trạm đo.
- **Thở dài sinh lý:** Balban và cộng sự, _Cell Reports Medicine_, 2023.
- **Viết việc cần làm trước khi ngủ:** Scullin và cộng sự, _Journal of Experimental Psychology: General_, 2018.
- **Caffeine:** mô hình một ngăn, hấp thu ~15 phút, bán thải 3–7 giờ tuỳ người.
- **Tuổi thọ:** đường Gompertz–Makeham khớp với tuổi thọ trung bình người Việt (≈74,5; nam ≈72, nữ ≈77). Đó là số liệu của cả dân số, giao diện nói rõ như vậy.

Mọi công thức nằm trong [`src/logic/`](src/logic) và có unit test.

## Thiết kế và chuyển động

Toàn bộ hệ thống thiết kế ở [`DESIGN.md`](DESIGN.md). Tóm tắt:

- **Bầu trời là một tấm ảnh được tính ra, không phải một bức vẽ.** Một shader WebGL2 tự viết (không three.js) dựng cảnh như một máy ảnh thật nhìn thấy: tán xạ Rayleigh, Mie và hấp thụ ozone trong khí quyển hình cầu; hai tầng mây theo phối cảnh có tự đổ bóng và tia sáng xuyên mây; biển phản xạ Fresnel với vệt nắng theo thống kê sóng Cox–Munk; đĩa mặt trời tối rìa và bẹt dần ở chân trời; lóa ống kính, phơi sáng tự động, tone map ACES và hạt film. Không có màu trời nào được viết tay: giờ xanh, hoàng hôn hay một sáng mù bụi đều rơi ra từ cùng một mô hình.
- **Cuộn là thời gian.** Đồng hồ trên thanh đầu trang lăn số theo giờ của bầu trời, và bầu trời “dừng” quanh giờ của từng chặng trong lúc bạn đọc. Lần cuộn đầu tiên chỉ làm một việc: đưa mặt trời lên.
- **Mỗi chặng thử được ngay.** Kéo giờ để thấy bụi mịn dày lên rồi tan đi trên chính bầu trời phía sau; đổi lương để thấy đôi giày thành mấy ngày công; thở theo một thấu kính kính; đếm số lần còn về nhà. Mọi con số do chính các hàm trong `src/logic/` tính ra.
- **Chất liệu.** Kính mờ có mép bắt sáng xoay về phía mặt trời, bóng đổ trượt về phía ngược lại, bốn lớp bóng thay cho một, và hạt nhiễu mịn trên bề mặt.
- **Chữ:** Fraunces (serif mềm, có trục SOFT) cho tiêu đề và Bricolage Grotesque cho giao diện, tự lưu trữ, chỉ tải hai phần chữ cần cho tiếng Việt. Trang chủ chỉ còn khoảng 500 từ.

### Hiệu năng

- Một vòng `requestAnimationFrame` duy nhất cho cuộn mượt, cảnh cuộn, hạt và bầu trời; không đọc layout trong khung hình.
- Cuộn mượt kiểu Lenis tự viết nhưng giữ cuộn gốc của trình duyệt (thanh cuộn, bàn phím, tìm trong trang, `position: sticky` đều chạy); cảm ứng giữ quán tính gốc.
- Bầu trời vẽ ở độ phân giải thích nghi: đo thời gian khung hình thật và hạ/nâng chất lượng (tắt luôn `backdrop-filter` ở mức thấp nhất); khi đứng yên thì chỉ vẽ nửa số khung.
- Preact thay React, không thư viện animation: JS trang chủ ~38 KB gzip (đã gồm toàn bộ shader) + Preact ~6 KB; mỗi công cụ là một chunk riêng 3–6 KB, tải trước khi bạn rê chuột vào nút.
- Nhiễu của mây và sóng được nướng một lần trên GPU vào hai texture 512², nên mỗi điểm ảnh chỉ đọc texture chứ không dựng lại nhiễu fractal ở mọi khung hình. Thiết bị yếu dùng bản shader ít bước hơn.
- Không xê dịch bố cục (CLS = 0): ứng dụng chỉ được gắn vào trang sau khi phông chữ đã nạp xong, và mọi chuyển động chỉ dùng `transform` và `opacity`.
- Tôn trọng `prefers-reduced-motion`: tắt cuộn mượt, mọi thứ hiện sẵn ở vị trí cuối, mây và sóng đứng yên; nội dung giữ nguyên.

## Bắt đầu

**Yêu cầu:** Node.js 22.12 trở lên. Không cần cơ sở dữ liệu, không cần biến môi trường.

```bash
git clone https://github.com/gmtigrisva123/Blooom-Project.git
cd Blooom-Project
npm install
npm run dev
```

| Lệnh              | Tác dụng                                               |
| ----------------- | ------------------------------------------------------ |
| `npm run dev`     | Chạy máy chủ phát triển                                |
| `npm run build`   | Build bản production vào `dist/`                       |
| `npm run preview` | Xem thử bản đã build                                   |
| `npm test`        | Chạy unit test của phần tính toán (`node:test`)        |
| `npm run lint`    | Kiểm tra mã bằng ESLint                                |
| `npm run format`  | Định dạng mã bằng Prettier                             |
| `npm run verify`  | Lint, kiểm tra định dạng, test và build (giống hệt CI) |

## Cấu trúc dự án

```
DESIGN.md                Hệ thống thiết kế
public/                  Biểu tượng, ảnh chia sẻ, manifest
src/
├── main.jsx             Khởi động: bầu trời, cuộn, cảnh, ứng dụng
├── app/                 Định tuyến, danh sách công cụ, khung "phòng" mở toàn màn hình
├── engine/              Vòng khung hình, cuộn mượt, cảnh cuộn, con trỏ, chất lượng thích nghi
├── gl/                  Shader bầu trời (GLSL), mô hình khí quyển, máy ảnh, quỹ đạo mặt trời/trăng, đo sáng
├── fx/                  Chữ tan thành bụi sao; ánh sáng mặt trời trên các tấm kính
├── landing/             Hành trình một ngày: hero, sáu chặng với bản xem trước tương tác, phần kết
├── rooms/               Sáu công cụ, mỗi cái một thư mục, tải theo nhu cầu
├── logic/               Tính toán thuần + unit test (không khí, tiền, thở, tuổi thọ, caffeine, giấc ngủ, .ics)
├── lib/                 Lưu trữ cục bộ, hooks, đường cong SVG
├── ui/                  Biểu tượng tự vẽ, điều khiển, thanh đầu, menu, thông báo
└── styles/              tokens → base → ui → chrome → landing → room
```

## Tự động hóa

| Quy trình                                                          | Khi nào chạy                        | Làm gì                                |
| ------------------------------------------------------------------ | ----------------------------------- | ------------------------------------- |
| [`ci.yml`](.github/workflows/ci.yml)                               | Mỗi push và pull request vào `main` | Lint, kiểm tra định dạng, test, build |
| [`deploy.yml`](.github/workflows/deploy.yml)                       | Push vào `main` + ngày 1 hằng tháng | Build và deploy lên GitHub Pages      |
| [`lighthouse.yml`](.github/workflows/lighthouse.yml)               | Ngày 1 hằng tháng                   | Chấm điểm hiệu năng, tiếp cận, SEO    |
| [`monthly-ui-review.yml`](.github/workflows/monthly-ui-review.yml) | Ngày 1 hằng tháng                   | Mở issue rà soát giao diện            |
| [`dependabot.yml`](.github/dependabot.yml)                         | Hằng tháng                          | Mở PR nâng cấp thư viện               |

## Công nghệ

[Preact](https://preactjs.com), [Vite](https://vite.dev), WebGL2 và GLSL viết tay, Web Audio cho âm thanh dẫn nhịp thở, phông [Fraunces](https://fonts.google.com/specimen/Fraunces) và [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque) qua Fontsource. Dữ liệu thời tiết và chất lượng không khí: [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).

## Đóng góp

Xem [CONTRIBUTING.md](CONTRIBUTING.md).

## Giấy phép

[MIT](LICENSE), © 2026 Viet Anh Ho.
