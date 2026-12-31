-- Hộp thư đi. Chỉ THÊM bảng
CREATE TABLE IF NOT EXISTS emails (
  id text PRIMARY KEY,
  dedupe_key text UNIQUE,
  user_id text REFERENCES users(id) ON DELETE SET NULL,
  kind text NOT NULL,
  to_email text NOT NULL,
  subject text NOT NULL,
  body text,
  status text NOT NULL DEFAULT 'PENDING',
  attempts integer NOT NULL DEFAULT 0,
  error text,
  ip text,
  tried_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emails_open_idx ON emails (status) WHERE status <> 'SENT';
CREATE INDEX IF NOT EXISTS emails_created_idx ON emails (created_at);
CREATE INDEX IF NOT EXISTS users_reset_idx ON users (reset_token) WHERE reset_token IS NOT NULL;
