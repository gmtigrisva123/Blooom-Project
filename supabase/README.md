# Supabase — nơi lưu dữ liệu người dùng

Blooom dùng **cơ sở dữ liệu PostgreSQL của Supabase** để lưu tài khoản, phiên
đăng nhập, không gian, ghi chép, việc cần làm và nhận xét AI. Máy chủ Blooom
(`server/`) nói chuyện thẳng với Postgres; nó **không** dùng Supabase Auth,
Storage hay REST API.

```
supabase/
├── config.toml                                  cấu hình cho Supabase CLI
└── migrations/
    └── 20261129000000_blooom_schema.sql         toàn bộ bảng (tệp sinh tự động)
```

## Các bảng

| Bảng                | Giữ gì                                                  |
| ------------------- | ------------------------------------------------------- |
| `users`             | Tài khoản: email, tên, mật khẩu đã băm (scrypt)         |
| `sessions`          | Phiên đăng nhập (cookie chỉ chứa mã phiên)              |
| `password_resets`   | Liên kết đặt lại mật khẩu (chỉ lưu SHA-256 của mã)      |
| `oauth_accounts`    | Liên kết đăng nhập Google / GitHub                      |
| `workspaces`        | Không gian của từng người                               |
| `records`           | Ghi chép: kế hoạch, quyết định, điều đang lo, thói quen |
| `record_revisions`  | Bản cũ của ghi chép, để khôi phục                       |
| `record_tasks`      | Việc cần làm tách ra từ ghi chép                        |
| `ai_evaluations`    | Các lần AI nhận xét                                     |
| `usage_logs`        | Nhật ký gọi AI (để đếm giới hạn, không chứa nội dung)   |
| `rate_limits`       | Bộ đếm chống dò mật khẩu và gọi AI quá nhiều            |
| `schema_migrations` | Đợt thay đổi cấu trúc nào đã chạy                       |

Mọi bảng đều **bật row level security và không có policy nào**. Nghĩa là khoá
`anon` / `authenticated` công khai của dự án Supabase **không đọc được gì**;
chỉ máy chủ Blooom (kết nối bằng vai trò `postgres`, chủ sở hữu bảng) mới đọc
ghi được. Đừng thêm policy hay dùng khoá Supabase ở phía trình duyệt.

## Cài đặt (5 phút)

1. Tạo dự án ở [supabase.com/dashboard](https://supabase.com/dashboard). Ghi lại
   mật khẩu cơ sở dữ liệu.
2. **Tạo bảng** — chọn một trong hai cách (hoặc bỏ qua: máy chủ tự tạo bảng ở
   lần chạy đầu):
   - _SQL Editor_: mở tệp `migrations/20261129000000_blooom_schema.sql`, dán
     vào **SQL Editor → New query**, bấm **Run**.
   - _Supabase CLI_:
     ```bash
     supabase link --project-ref <mã-dự-án>
     ```
     ```bash
     supabase db push
     ```
3. **Lấy chuỗi kết nối**: bấm **Connect** ở đầu trang dự án → **Connection
   string** → chọn **Transaction pooler** (cổng `6543`). Nó có dạng:
   ```
   postgresql://postgres.<mã-dự-án>:<mật-khẩu>@aws-0-<vùng>.pooler.supabase.com:6543/postgres
   ```
   Trên Vercel phải dùng _pooler_: địa chỉ trực tiếp `db.<mã>.supabase.co` chỉ
   có IPv6 nên hàm Vercel không tới được.
4. **Đặt biến môi trường** (Vercel: _Project → Settings → Environment
   Variables_; chạy trên máy: tệp `.env`):
   ```
   DATABASE_URL=postgresql://postgres.<mã-dự-án>:<mật-khẩu>@aws-0-<vùng>.pooler.supabase.com:6543/postgres
   APP_URL=https://<tên-miền-của-bạn>
   ```
   Mật khẩu có ký tự đặc biệt (`@ # / ?`…) thì phải mã hoá URL, ví dụ `@` → `%40`.
5. Deploy lại (Vercel: _Deployments → Redeploy_). Mở `/api/auth/session`: thấy
   `{"user":null,…}` là đã kết nối được.

## Mã hoá kết nối (SSL)

Mặc định (`DATABASE_SSL=auto`) máy chủ tự **mã hoá** mọi kết nối tới máy chủ
`*.supabase.com` / `*.supabase.co`. Supabase ký chứng chỉ bằng CA riêng, nên
mặc định không kiểm tra chứng chỉ theo kho gốc của hệ thống (nếu kiểm tra thì
sẽ lỗi `self-signed certificate in certificate chain`). Muốn kiểm tra đầy đủ:
tải chứng chỉ ở **Database Settings → SSL Configuration**, rồi đặt

```
DATABASE_SSL=verify
DATABASE_CA_CERT="-----BEGIN CERTIFICATE-----\n…\n-----END CERTIFICATE-----"
```

## Khi thêm thay đổi cấu trúc

Nguồn gốc duy nhất là `server/db/migrations.ts`. Thêm một đợt mới ở cuối mảng
`MIGRATIONS` (đừng sửa đợt đã phát hành), rồi sinh lại tệp SQL:

```bash
npm run supabase:sql
```

`npm test` sẽ báo lỗi nếu tệp trong `supabase/migrations` cũ hơn `MIGRATIONS`.
