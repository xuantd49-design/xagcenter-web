# XAGCenter Web

Web bán & phát hành plugin AutoCAD XAGCenter (nhôm kính): landing, tài khoản, thuê bao,
bản quyền (license), tải plugin, duyệt thanh toán, quản trị, thống kê.

- **Stack:** Next.js 14 (App Router, TypeScript) · Tailwind · Drizzle ORM · PostgreSQL
- **Deploy:** xem **HUONG-DAN-DEPLOY.md**

## Chạy thử trên máy (tuỳ chọn)
```bash
npm install
# tạo file .env với DATABASE_URL (xem .env.example)
npm run db:push      # tạo bảng
npm run seed         # dữ liệu mẫu + admin
npm run dev
```

## API cho plugin
`POST /api/license/verify` với `{ "key": "...", "machineId": "..." }`
→ `{ valid, expiresAt, daysLeft, name }` hoặc `{ valid:false, reason }`.

Admin mặc định (đổi/xoá sau khi deploy): `admin@xagcenter.com` / `admin123`
