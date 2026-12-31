-- Gói sản phẩm: giới hạn máy, quyền lợi. Chỉ THÊM cột / bảng
ALTER TABLE plans ADD COLUMN IF NOT EXISTS max_devices integer NOT NULL DEFAULT 1;
ALTER TABLE plans ADD COLUMN IF NOT EXISTS perks text;
ALTER TABLE licenses ADD COLUMN IF NOT EXISTS max_devices integer NOT NULL DEFAULT 1;
ALTER TABLE releases ADD COLUMN IF NOT EXISTS withdrawn boolean NOT NULL DEFAULT false;
-- Đơn hàng giữ đúng thời hạn và số máy lúc khách đặt, dù sau đó gói bị sửa
ALTER TABLE payments ADD COLUMN IF NOT EXISTS order_days integer;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS order_devices integer;
UPDATE payments p SET order_days = l.days, order_devices = l.max_devices FROM plans l WHERE l.id = p.plan_id AND p.order_days IS NULL AND p.status IN ('PENDING', 'AWAITING');
-- Thời gian dùng thử giờ đọc từ gói; web đang áp dụng 7 ngày nên sửa giá trị 14 cũ cho khớp
UPDATE plans SET days = 7 WHERE code = 'trial' AND days = 14;

-- Máy đang gắn: một License có thể có nhiều máy
CREATE TABLE IF NOT EXISTS license_devices (
  license_id text NOT NULL REFERENCES licenses(id) ON DELETE CASCADE,
  machine_id text NOT NULL,
  bound_at timestamptz,
  last_check timestamptz,
  PRIMARY KEY (license_id, machine_id)
);
CREATE INDEX IF NOT EXISTS ld_machine_idx ON license_devices (machine_id);
INSERT INTO license_devices (license_id, machine_id, bound_at, last_check)
  SELECT l.id, l.machine_id, (SELECT max(e.created_at) FROM device_events e WHERE e.license_id = l.id AND e.machine_id = l.machine_id AND e.event = 'BIND'), l.last_check
  FROM licenses l WHERE l.machine_id IS NOT NULL
  ON CONFLICT DO NOTHING;
CREATE INDEX IF NOT EXISTS pay_approved_idx ON payments (approved_at) WHERE status = 'APPROVED';
CREATE INDEX IF NOT EXISTS users_created_idx ON users (created_at);
