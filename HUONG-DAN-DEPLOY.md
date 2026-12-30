# Hướng dẫn đưa web XAGCenter lên mạng

Cần 2 tài khoản **miễn phí**: **Neon** (database) + **Vercel** (web). Tổng ~15 phút, không cần cài gì trên máy.

---

## Bước 1 — Tạo Database (Neon)

1. Vào **https://neon.com** → **Sign up** (đăng nhập bằng Google hoặc GitHub).
2. **Create project** → đặt tên `xagcenter` → chọn region gần (Singapore) → **Create**.
3. Mở **SQL Editor** (menu bên trái).
4. Mở file **`db/init.sql`** (trong bộ code), copy **toàn bộ nội dung**, dán vào SQL Editor → bấm **Run**.
   → Lệnh này tạo đủ 11 bảng + dữ liệu mẫu (3 gói, 5 hãng nhôm, 1 release, 1 admin).
5. Vào **Connection Details** (hoặc Dashboard) → bật **Pooled connection** → **copy** chuỗi *Connection string*.
   Dạng: `postgresql://....neon.tech/neondb?sslmode=require`
   → **Lưu lại**, đây là `DATABASE_URL`.

---

## Bước 2 — Đưa code lên GitHub

1. Tạo tài khoản **https://github.com** (nếu chưa có).
2. **New repository** → tên `xagcenter-web` → chọn **Private** → **Create repository**.
3. Ở trang repo trống, bấm **"uploading an existing file"**.
4. Giải nén bộ code t gửi, **kéo-thả toàn bộ** file & thư mục vào (KHÔNG cần `node_modules` — bộ zip đã bỏ sẵn).
5. **Commit changes**.

> Nếu quen dùng `git`: `git init && git add . && git commit -m "init" && git push` lên repo.

---

## Bước 3 — Deploy (Vercel)

1. Vào **https://vercel.com** → **Sign up** bằng **GitHub**.
2. **Add New → Project** → chọn repo `xagcenter-web` → **Import**.
3. Mục **Environment Variables**, thêm các biến (tên = giá trị):

   | Tên biến | Giá trị |
   |---|---|
   | `DATABASE_URL` | *(chuỗi Neon ở Bước 1)* |
   | `BANK_NAME` | Vietcombank *(ngân hàng của bạn)* |
   | `BANK_ACCOUNT` | *(số tài khoản nhận tiền)* |
   | `BANK_HOLDER` | *(tên chủ tài khoản)* |

4. Bấm **Deploy** → đợi ~2 phút → có link web dạng `xagcenter-web.vercel.app`.

---

## Bước 4 — Kiểm tra & bảo mật admin

1. Mở link web → thấy trang chủ.
2. **Tạo tài khoản của bạn** trên web (nút Đăng ký).
3. Vào lại Neon **SQL Editor**, chạy để biến tài khoản bạn thành admin:
   ```sql
   UPDATE users SET role='ADMIN' WHERE email='EMAIL-CUA-BAN@gmail.com';
   ```
4. **Xoá admin mặc định** (quan trọng — bảo mật):
   ```sql
   DELETE FROM users WHERE email='admin@xagcenter.com';
   ```
5. Đăng nhập lại bằng tài khoản của bạn → vào `/admin` để quản trị.

> Admin mặc định tạm thời: `admin@xagcenter.com` / `admin123` — chỉ để test, **hãy xoá** như trên.

---

## Sau khi chạy

- **File cài plugin:** thay `public/downloads/XAGCenter-Setup-v1.4.0.zip` bằng bộ cài thật, rồi deploy lại (hoặc t làm chức năng upload trong admin).
- **Đổi thông tin ngân hàng:** sửa Environment Variables trong Vercel → Redeploy.
- **Tên miền riêng:** Vercel → Project → Settings → Domains → thêm domain.
- **Cập nhật web sau này:** chỉ cần push code mới lên GitHub, Vercel tự deploy lại.

---

## Tài khoản & liên kết cần nhớ

- Neon: database (chuỗi `DATABASE_URL`).
- GitHub: chứa code.
- Vercel: chạy web + biến môi trường.

Khi xong, gửi t link web để t kiểm tra cùng.
