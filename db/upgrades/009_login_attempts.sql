-- Chặn dò mật khẩu. Chỉ THÊM bảng
CREATE TABLE IF NOT EXISTS login_attempts (
  id text PRIMARY KEY,
  email text NOT NULL,
  ip text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_attempts_email_idx ON login_attempts (email, created_at);
CREATE INDEX IF NOT EXISTS login_attempts_ip_idx ON login_attempts (ip, created_at);
