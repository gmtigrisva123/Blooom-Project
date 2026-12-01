<div align="center">

<img src="public/favicon.svg" alt="" width="88" />

# Blooom

**Cho một ngày dễ thở hơn.**

Sáu công cụ nhỏ cho sáu chuyện rất thật của đời sống hôm nay — đặt dọc một ngày, từ bình minh trên biển tới nửa đêm. Và một **không gian riêng** để viết ra điều đang nghĩ rồi nhờ AI làm sáng tỏ thành việc làm được.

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

Sáu công cụ không cần tài khoản, không quảng cáo, không theo dõi. Mọi thứ bạn nhập vào chúng nằm trong `localStorage` của trình duyệt; công cụ Trời hôm nay chỉ gửi **toạ độ** tới Open-Meteo. Dữ liệu tải về được (JSON) hoặc xoá sạch ngay ở cuối trang.

## Không gian làm việc · `/app`

Phần có tài khoản. Bạn viết một **ghi chép** thuộc một trong bốn loại — _kế hoạch_, _quyết định_, _điều đang lo_, _thói quen_ — và bấm **Nhờ Blooom nhận xét**. AI đọc và trả về các thẻ có cấu trúc, điền dần ngay trong lúc nó đang viết:

| Thẻ                        | Cho bạn biết                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Độ sáng tỏ**             | Một con số 0–100: ghi chép đã đủ rõ để bắt tay vào làm chưa. Vẽ bằng một mặt trời lên dần khỏi chân trời.                |
| **Nhận xét cốt lõi**       | Một hai câu nói thẳng điều quan trọng nhất.                                                                              |
| **Bốn tiêu chí**           | Mỗi loại ghi chép có bốn câu hỏi riêng, mỗi câu một thanh điểm. Mở ra để đọc lý do, hoặc **xem lại riêng** một tiêu chí. |
| **Điểm sáng / Điểm nghẽn** | Cái đã tốt và cái đang vướng.                                                                                            |
| **Việc nên làm tiếp**      | Vài bước nhỏ. Bấm **Thêm** là thành việc cần làm của ghi chép đó.                                                        |
| **Gợi ý viết lại**         | Một câu trong ghi chép và cách viết rõ hơn. **Áp dụng ngay** để thay tại chỗ, **So sánh trước / sau**, **Hoàn tác**.     |

Điểm tổng luôn là trung bình cộng của bốn tiêu chí, do máy chủ tính chứ không lấy từ model, nên con số to không bao giờ mâu thuẫn với bốn thanh bên dưới. Câu trả lời của model được kiểm lại trước khi lưu: tiêu chí lạ bị bỏ, điểm bị kẹp về 0–100, và một gợi ý viết lại chỉ được giữ nếu câu nó trích **có thật** trong ghi chép.

Ngoài ra: nhiều không gian cho một tài khoản, danh sách việc cần làm gom theo ghi chép, bảng lệnh `Ctrl/⌘ K` (tìm không cần gõ dấu), tự lưu khi gõ, xoá có hoàn tác, giao diện tối/sáng, quên mật khẩu (liên kết đặt lại gửi qua email bằng [Resend](https://resend.com); khi chạy thử, liên kết in ra nhật ký máy chủ), tải toàn bộ dữ liệu về hoặc xoá hẳn tài khoản.

Ghi chép của không gian được lưu trên máy chủ. Khi bạn nhờ nhận xét, nội dung ghi chép đó được gửi qua [freellmapi](https://github.com/tashfeenahmed/freellmapi) tới một nhà cung cấp AI — xem [SECURITY.md](SECURITY.md).

### Các con số đứng trên đâu

- **Không khí:** mốc AQI PM2.5 theo bản sửa đổi 2024 của US EPA, nhãn theo cách gọi VN_AQI (Tốt → Nguy hại). Dự báo là mô hình CAMS (Copernicus), không phải trạm đo.
- **Thở dài sinh lý:** Balban và cộng sự, _Cell Reports Medicine_, 2023.
- **Viết việc cần làm trước khi ngủ:** Scullin và cộng sự, _Journal of Experimental Psychology: General_, 2018.
- **Caffeine:** mô hình một ngăn, hấp thu ~15 phút, bán thải 3–7 giờ tuỳ người.
- **Tuổi thọ:** đường Gompertz–Makeham khớp với tuổi thọ trung bình người Việt (≈74,5; nam ≈72, nữ ≈77). Đó là số liệu của cả dân số, giao diện nói rõ như vậy.

Mọi công thức nằm trong [`src/logic/`](src/logic) và có unit test.

## Giới thiệu, báo chí và pháp lý

Bốn trang đọc mở trong cùng lớp với sáu công cụ, mỗi trang dưới bầu trời của một giờ riêng:

| Đường dẫn         | Trang                                                                                                                                                                                                            |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/gioi-thieu`     | Câu chuyện, ba nguyên tắc, nguồn khoa học của từng con số, cách bầu trời được làm ra.                                                                                                                            |
| `/bao-chi`        | Bộ tư liệu báo chí: thông tin nhanh, đoạn giới thiệu ba độ dài có nút chép, những góc để viết, ảnh chụp 2×, logo, biểu tượng, màu, chữ, cách viết tên, liên hệ, và **tải trọn bộ (.zip)** kèm thông cáo báo chí. |
| `/quyen-rieng-tu` | Chính sách quyền riêng tư viết theo đúng cách Blooom xử lý dữ liệu, có nút tải hoặc xoá dữ liệu của sáu công cụ ngay trong trang.                                                                                |
| `/dieu-khoan`     | Điều khoản sử dụng: dịch vụ miễn phí, nội dung là của bạn, các con số là ước tính chứ không phải lời khuyên y tế hay tài chính.                                                                                  |

Đường dẫn lạ mở một trang **404** thật (máy chủ trả mã 404), với lối quay về sáu công cụ.

**Mỗi đường dẫn có thẻ chia sẻ riêng.** Lúc build, [`scripts/site/html.ts`](scripts/site/html.ts) viết một bản `index.html` cho từng công cụ và trang (`tho.html`, `bao-chi.html`…) với tiêu đề, mô tả, liên kết chuẩn, ảnh 1200×630 và dữ liệu có cấu trúc của riêng nó — Zalo, Facebook hay Slack không chạy JavaScript, nên đây là cách duy nhất để một link `/tho` hiện đúng là Thở. Cùng lúc build viết `sitemap.xml`, `robots.txt`, `404.html` và đóng gói `press/blooom-bo-tu-lieu.zip`.

Ảnh chia sẻ trong `public/og/` được vẽ bằng chính bầu trời WebGL, còn ảnh chụp, logo và biểu tượng trong `public/press/` được chụp từ trang thật lúc 06:40 một buổi sáng Hà Nội (thời tiết giả lập cố định). Vẽ lại tất cả bằng `npm run press:assets` khi giao diện đổi. Văn bản báo chí nằm ở [`docs/press/`](docs/press); danh sách việc trước ngày ra mắt và bản nháp bài đăng ở [`docs/launch/`](docs/launch/README.md).

Địa chỉ liên hệ trên các trang đặt bằng `VITE_CONTACT_EMAIL` và `VITE_PRESS_EMAIL` lúc build; thiếu thì trang trỏ về GitHub của dự án thay vì bịa ra một địa chỉ.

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

**Yêu cầu:** Node.js 22.12 trở lên. Không cần cài cơ sở dữ liệu: khi không có `DATABASE_URL`, máy chủ dùng PGlite (PostgreSQL nhúng) và tự tạo bảng.

```bash
git clone https://github.com/gmtigrisva123/Blooom-Project.git
cd Blooom-Project
npm install
npm run dev
```

`npm run dev` chạy cả hai: trang web ở <http://localhost:3000> và API ở `:8787` (trang web tự chuyển `/api` sang đó). Đăng ký một tài khoản ở `/dang-ky` là vào thẳng không gian.

### Bật phần AI

Mọi lời gọi AI đi qua **một** cửa: [`server/services/aiGateway.ts`](server/services/aiGateway.ts), nói chuyện với [freellmapi](https://github.com/tashfeenahmed/freellmapi) — bộ định tuyến chuẩn OpenAI (`/v1`) gom tầng miễn phí của nhiều nhà cung cấp và tự chuyển sang model khác khi một bên chạm giới hạn.

1. Chạy freellmapi theo [hướng dẫn của nó](https://github.com/tashfeenahmed/freellmapi#quick-start) (mặc định ở `http://localhost:3001`), thêm khoá của các nhà cung cấp ở trang **Keys**.
2. Chép `.env.example` thành `.env`, điền `FREELMAPI_BASE_URL=http://localhost:3001/v1` và `FREELMAPI_API_KEY` (khoá "unified" `freellmapi-…` ở đầu trang Keys).
3. Chạy lại `npm run dev`. Huy hiệu ở góc dưới thanh bên chuyển sang **AI sẵn sàng**.

Lớp cổng này tự lo phần còn lại:

- **Thử lại có chừng mực.** Lỗi `429`, `5xx`, hết giờ hay rớt kết nối được thử lại với độ trễ tăng gấp đôi có jitter; nếu máy chủ nói rõ `Retry-After` thì chờ đúng chừng đó. Mỗi lần thử lại đổi chiến lược định tuyến (`auto` → `auto:reliable` → `auto:fast`), để không hỏi lại đúng câu vừa hỏng.
- **Canh kết nối im lặng.** Giới hạn riêng cho thời gian tới byte đầu, khoảng lặng giữa hai mẩu stream, một lần gọi và cả lượt.
- **Stream đứt giữa chừng** thì bỏ phần đã nhận và làm lại sạch sẽ; câu trả lời không đọc được thì nhờ model sửa đúng một lần.
- **Người dùng chỉ thấy một huy hiệu**: _AI sẵn sàng_, _AI đang đông_, _AI tạm nghỉ_ (kèm chừng nào trở lại) hoặc _AI chưa bật_. Tên model, tên nhà cung cấp và mã lỗi không bao giờ lên giao diện; chúng nằm trong bảng `usage_logs` cho người vận hành.

Sức chứa thật vẫn là tổng hạn mức miễn phí của các khoá bạn nạp vào freellmapi. Khi cả cụm cùng hết lượt, Blooom nói điều đó nhẹ nhàng và cho biết khi nào thử lại; ghi chép vẫn lưu bình thường.

Chưa có khoá mà muốn thử giao diện? `npm run dev:ai-stub` chạy một gateway giả lập ở `:3001` nói đúng giao thức của freellmapi (khoá `freellmapi-dev-stub`). Nhận xét của nó là văn mẫu ghép theo quy tắc, **không phải AI**.

### Lệnh

| Lệnh                   | Tác dụng                                                             |
| ---------------------- | -------------------------------------------------------------------- |
| `npm run dev`          | Chạy API và trang web cùng lúc                                       |
| `npm run dev:ai-stub`  | Gateway giả lập freellmapi để thử giao diện khi chưa có khoá         |
| `npm run press:assets` | Vẽ lại ảnh chia sẻ, ảnh chụp, logo cho báo chí (cần `npm run dev`)   |
| `npm run build`        | Build trang vào `dist/`                                              |
| `npm run build:server` | Biên dịch máy chủ vào `dist-server/`                                 |
| `npm start`            | Chạy máy chủ đã biên dịch; nếu có `dist/` thì phục vụ luôn trang web |
| `npm test`             | Unit test và test tích hợp API (`node:test`, PGlite trong bộ nhớ)    |
| `npm run typecheck`    | Kiểm tra kiểu TypeScript                                             |
| `npm run lint`         | Kiểm tra mã bằng ESLint                                              |
| `npm run format`       | Định dạng mã bằng Prettier                                           |
| `npm run verify`       | Lint, định dạng, kiểu, test và build (giống hệt CI)                  |

### Triển khai

| Nơi chạy             | Cách làm                                                                                                                                                                                                                                                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Một máy chủ Node** | `BASE_PATH=/ npm run build && npm run build:server && npm start`. Một tiến trình, một cổng: API, trang web, và chuyển hướng `/app/*` về trang đăng nhập khi chưa có phiên. Đây là đường đã được kiểm thử đầu-cuối.                                                                                                                                     |
| **Vercel**           | `vercel.json` build trang tĩnh và đưa `/api/*` vào hàm [`api/index.ts`](api/index.ts). Bắt buộc đặt `DATABASE_URL` (PostgreSQL, ví dụ Supabase — xem [`supabase/README.md`](supabase/README.md)), `APP_URL` và các biến `FREELMAPI_*` trỏ tới một freellmapi truy cập được từ internet. Cấu hình có sẵn nhưng **chưa được chạy thử trên Vercel thật**. |
| **GitHub Pages**     | Chỉ phục vụ tệp tĩnh, nên [`deploy.yml`](.github/workflows/deploy.yml) build với `VITE_WORKSPACE=off`: có sáu công cụ và bốn trang đọc, không có không gian làm việc. Mỗi đường dẫn đã có tệp HTML riêng, nên không cần mẹo sao chép `404.html`.                                                                                                       |

Biến môi trường đầy đủ ở [`.env.example`](.env.example).

## Cấu trúc dự án

```
DESIGN.md                Hệ thống thiết kế (trang chủ và không gian làm việc)
index.html               Trang chủ: hành trình một ngày và sáu công cụ
app.html                 Không gian làm việc: đăng nhập, ghi chép, nhận xét
api/index.ts             Điểm vào cho Vercel
public/                  Biểu tượng, manifest, og/ (ảnh chia sẻ), press/ (ảnh cho báo chí)
docs/press/              Thông cáo báo chí và thông tin nhanh (vào bộ .zip ở /bao-chi)
docs/launch/             Việc cần làm trước ngày ra mắt, bản nháp bài đăng
scripts/site/            Lúc build: HTML riêng cho từng đường dẫn, CSP, sitemap, robots, zip
scripts/press-assets.mjs Vẽ lại ảnh chia sẻ và bộ ảnh báo chí
supabase/                Nơi lưu dữ liệu người dùng trên Supabase: bảng SQL, cấu hình CLI, hướng dẫn
shared/                  Dùng chung cho trình duyệt và máy chủ: bốn loại ghi chép và tiêu chí,
                         thang điểm, so sánh trước/sau, kiểu dữ liệu của API
server/
├── index.ts             Máy chủ Node: API + trang đã build + chặn /app khi chưa đăng nhập
├── app.ts               Ứng dụng Hono: route, kiểm tra nguồn gốc, định dạng lỗi
├── env.ts               Đọc và kiểm tra biến môi trường
├── auth/                Băm mật khẩu (scrypt), phiên, tài khoản, OAuth
├── db/                  Schema Drizzle, migration, kết nối PostgreSQL hoặc PGlite
├── routes/              /auth, /account, /workspaces, /records, /tasks, /evaluations
├── services/            aiGateway (freellmapi), lời nhắc, đọc JSON đang stream, kiểm tra và lưu nhận xét
└── testing/             Gateway giả lập và bộ khung test
src/
├── main.jsx             Khởi động trang chủ: bầu trời, cuộn, cảnh, ứng dụng
├── app/ engine/ gl/ fx/ landing/ rooms/ logic/ lib/ ui/ styles/   Trang chủ và sáu công cụ
├── pages/               Giới thiệu, Báo chí, Quyền riêng tư, Điều khoản, 404
└── workspace/           Không gian làm việc (Preact + TypeScript + signals)
    ├── state.ts         Toàn bộ trạng thái và thao tác: tự lưu, cập nhật lạc quan, chạy nhận xét
    ├── lib/             API client, router, định dạng tiếng Việt, hooks
    ├── auth/ shell/ views/ insight/ ui/   Đăng nhập · khung · màn hình · thẻ nhận xét · thành phần nhỏ
    └── styles/          tokens → base → shell → views → insight → auth
```

## Tự động hóa

| Quy trình                                                          | Khi nào chạy                        | Làm gì                              |
| ------------------------------------------------------------------ | ----------------------------------- | ----------------------------------- |
| [`ci.yml`](.github/workflows/ci.yml)                               | Mỗi push và pull request vào `main` | Lint, định dạng, kiểu, test, build  |
| [`deploy.yml`](.github/workflows/deploy.yml)                       | Push vào `main` + ngày 1 hằng tháng | Build bản tĩnh, deploy GitHub Pages |
| [`lighthouse.yml`](.github/workflows/lighthouse.yml)               | Ngày 1 hằng tháng                   | Chấm điểm hiệu năng, tiếp cận, SEO  |
| [`monthly-ui-review.yml`](.github/workflows/monthly-ui-review.yml) | Ngày 1 hằng tháng                   | Mở issue rà soát giao diện          |
| [`dependabot.yml`](.github/dependabot.yml)                         | Hằng tháng                          | Mở PR nâng cấp thư viện             |

## Công nghệ

**Trang chủ:** [Preact](https://preactjs.com), [Vite](https://vite.dev), WebGL2 và GLSL viết tay, Web Audio cho âm thanh dẫn nhịp thở, phông [Fraunces](https://fonts.google.com/specimen/Fraunces) và [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque) qua Fontsource. Dữ liệu thời tiết và chất lượng không khí: [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).

**Không gian làm việc:** Preact + TypeScript + [@preact/signals](https://preactjs.com/guide/v10/signals/), phông [Geist](https://vercel.com/font) và Geist Mono. **Máy chủ:** [Hono](https://hono.dev), [Drizzle ORM](https://orm.drizzle.team), PostgreSQL hoặc [PGlite](https://pglite.dev), [Zod](https://zod.dev). **AI:** [freellmapi](https://github.com/tashfeenahmed/freellmapi).

## Đóng góp

Xem [CONTRIBUTING.md](CONTRIBUTING.md).

## Giấy phép

[MIT](LICENSE), © 2026 Viet Anh Ho.
