-- Chỉ THÊM cột / bảng, không xoá hay sửa dữ liệu cũ
ALTER TABLE users ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE users ADD COLUMN IF NOT EXISTS lock_reason text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at timestamptz;

ALTER TABLE payments ADD COLUMN IF NOT EXISTS txn_code text;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS claimed_at timestamptz;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS processed_at timestamptz;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS processed_by text REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS license_id text REFERENCES licenses(id) ON DELETE SET NULL;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS granted_days integer;
-- một mã giao dịch ngân hàng chỉ được dùng để duyệt một đơn
CREATE UNIQUE INDEX IF NOT EXISTS pay_txn_approved_uq ON payments (upper(txn_code)) WHERE txn_code IS NOT NULL AND status IN ('APPROVED', 'REFUNDED');

CREATE TABLE IF NOT EXISTS audit_logs (
  id text PRIMARY KEY,
  actor_id text REFERENCES users(id) ON DELETE SET NULL,
  actor_email text,
  action text NOT NULL,
  target_type text,
  target_id text,
  target_label text,
  ok boolean NOT NULL DEFAULT true,
  detail text,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_created_idx ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS audit_target_idx ON audit_logs (target_type, target_id);

CREATE TABLE IF NOT EXISTS notifications (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'info',
  title text NOT NULL,
  body text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notif_user_idx ON notifications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS device_events (
  id text PRIMARY KEY,
  license_id text NOT NULL REFERENCES licenses(id) ON DELETE CASCADE,
  machine_id text NOT NULL,
  event text NOT NULL,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dev_license_idx ON device_events (license_id, created_at DESC);
