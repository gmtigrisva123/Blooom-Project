# Hướng dẫn đóng góp

Cảm ơn bạn đã quan tâm tới Blooom! Tài liệu này mô tả cách gửi thay đổi sao cho được
duyệt nhanh nhất.

## Chuẩn bị môi trường

Cần Node.js 22.12 trở lên. Không cần cơ sở dữ liệu hay biến môi trường.

```bash
git clone https://github.com/gmtigrisva123/Blooom-Project.git
cd Blooom-Project
npm install
npm run dev
```

## Quy trình làm việc

1. **Mở issue trước** khi bắt tay vào thay đổi lớn, để tránh làm trùng hoặc làm sai hướng.
2. Tạo nhánh từ `main` với tên mô tả rõ việc:
   ```bash
   git switch -c feat/troi-canh-bao-nang-nong
   ```
3. Viết code, giữ nguyên phong cách của mã xung quanh.
4. Chạy `npm run verify` — lệnh này chạy đúng những gì CI sẽ chạy (lint, định dạng, test, build).
5. Commit theo quy ước bên dưới, đẩy nhánh lên và mở pull request.

## Quy ước commit

Dự án dùng [Conventional Commits](https://www.conventionalcommits.org/):

```
<loại>(<phạm vi>): <mô tả ngắn, thể mệnh lệnh>
```

| Loại       | Dùng khi                            |
| ---------- | ----------------------------------- |
| `feat`     | Thêm tính năng mới                  |
| `fix`      | Sửa lỗi                             |
| `style`    | Thay đổi giao diện, không đổi logic |
| `refactor` | Dọn dẹp mã, không đổi hành vi       |
| `perf`     | Cải thiện hiệu năng                 |
| `docs`     | Tài liệu                            |
| `test`     | Thêm hoặc sửa test                  |
| `chore`    | Cấu hình, phụ thuộc, công cụ        |
| `ci`       | Quy trình tự động                   |

Ví dụ:

```
feat(tho): thêm bài thở 4-4-6 cho trẻ em
fix(dem-nay): tính đúng caffeine khi đã quá giờ ngủ
perf(sky): giảm số lớp nhiễu của mây ở chất lượng thấp
```

## Tiêu chuẩn mã nguồn

- **Ngôn ngữ giao diện là tiếng Việt có dấu.** Chú thích trong mã viết bằng tiếng Anh.
- **Preact, không phải React.** Dùng `class`, và tên thuộc tính SVG có gạch nối
  (`stroke-width`, không phải `strokeWidth`). Ô nhập chữ dùng `onInput`. Giá trị `style` dạng
  số phải kèm đơn vị (`'12px'`) — Preact 11 không tự thêm `px`.
- **Không đọc layout trong khung hình.** Mã chạy theo `useFrame`/`useScene` chỉ được tính toán
  và ghi `transform`, `opacity` hoặc biến CSS. Kích thước đo một lần khi có thay đổi
  (xem `engine/scenes.js`, `rooms/shared.jsx#useRoomRect`).
- **Đừng để Preact và vòng khung hình cùng ghi một chỗ.** Phần tử mà vòng khung hình ghi
  `textContent` không được có con do Preact render (xem `rooms/tho/ThoRoom.jsx`).
- **Màu và tông.** Không viết mã màu trực tiếp trong thành phần; dùng biến trong
  [`src/styles/tokens.css`](src/styles/tokens.css). Một vùng nằm trên trời sáng thì mang lớp
  `tone-dark`, trên trời tối thì `tone-light`.
- **Tính toán đặt trong `src/logic/` và có test.** Mọi con số hiển thị cho người dùng (giờ đẹp
  để chạy bộ, caffeine còn lại, số ngày bên bố mẹ...) phải đi qua một hàm thuần có test
  `node:test` bên cạnh.
- **Riêng tư theo mặc định.** Không thêm dịch vụ phân tích, không gửi dữ liệu người dùng đi đâu.
  Gọi mạng mới phải được nêu trong README và SECURITY.
- **Tôn trọng giảm chuyển động.** Mọi hiệu ứng mới phải có trạng thái tĩnh khi
  `prefers-reduced-motion` bật.

## Kiểm tra trước khi gửi PR

```bash
npm run verify
```

Ngoài ra hãy tự kiểm tra bằng tay:

- [ ] Thử ở 375px và ở 1280px trở lên
- [ ] Cuộn hết một ngày từ 05:30 tới 00:00 — không có chữ nào nằm trên nền khó đọc
- [ ] Mở và đóng từng công cụ bạn đã sửa, cả bằng nút "Về hành trình" lẫn nút quay lại của
      trình duyệt
- [ ] Bật "giảm chuyển động" của hệ điều hành và thử lại
- [ ] Console trình duyệt không có lỗi mới
- [ ] Đi được bằng phím Tab qua các phần tử mới, viền focus nhìn thấy rõ

## Pull request

- Mỗi PR giải quyết một việc. PR nhỏ được duyệt nhanh hơn nhiều.
- **Bắt buộc kèm ảnh chụp màn hình** nếu có thay đổi giao diện.
- Điền đầy đủ mẫu PR.
- CI phải xanh trước khi merge.

## Báo lỗi

Dùng [mẫu báo lỗi](https://github.com/gmtigrisva123/Blooom-Project/issues/new?template=bug_report.yml).
Ghi rõ trình duyệt, kích thước màn hình, công cụ nào và các bước tái hiện.

Với vấn đề bảo mật, đừng mở issue công khai — xem [SECURITY.md](SECURITY.md).
