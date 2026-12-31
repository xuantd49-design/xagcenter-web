-- Tên máy tính, để khách nhận ra máy khi tự gỡ. Chỉ THÊM cột
ALTER TABLE license_devices ADD COLUMN IF NOT EXISTS name text;
