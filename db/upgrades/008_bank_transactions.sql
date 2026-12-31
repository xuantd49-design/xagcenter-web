-- Tiền vào do SePay báo. Chỉ THÊM bảng
CREATE TABLE IF NOT EXISTS bank_transactions (
  id text PRIMARY KEY,
  gateway text,
  account text,
  amount bigint NOT NULL,
  content text NOT NULL DEFAULT '',
  ref_code text,
  tx_at timestamptz,
  status text NOT NULL DEFAULT 'NEW',
  reason text,
  payment_id text REFERENCES payments(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bank_tx_created_idx ON bank_transactions (created_at DESC);
CREATE INDEX IF NOT EXISTS bank_tx_payment_idx ON bank_transactions (payment_id);
