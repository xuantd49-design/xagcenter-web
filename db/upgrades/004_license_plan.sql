-- Chỉ THÊM cột, rồi điền gói cho License cũ theo thuê bao mới nhất của khách
ALTER TABLE licenses ADD COLUMN IF NOT EXISTS plan_id text REFERENCES plans(id) ON DELETE SET NULL;
ALTER TABLE licenses ADD COLUMN IF NOT EXISTS note text;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS license_id text REFERENCES licenses(id) ON DELETE SET NULL;
UPDATE licenses l SET plan_id = (SELECT s.plan_id FROM subscriptions s WHERE s.user_id = l.user_id AND s.status <> 'CANCELLED' ORDER BY s.created_at DESC LIMIT 1) WHERE l.plan_id IS NULL;
UPDATE subscriptions s SET license_id = l.id FROM licenses l WHERE s.license_id IS NULL AND l.user_id = s.user_id AND (SELECT count(*) FROM licenses x WHERE x.user_id = s.user_id) = 1;
CREATE INDEX IF NOT EXISTS dev_machine_idx ON device_events (machine_id);
CREATE INDEX IF NOT EXISTS lic_machine_idx ON licenses (machine_id);
