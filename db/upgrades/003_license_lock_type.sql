-- Chỉ THÊM trạng thái "tạm khoá" cho License
ALTER TYPE license_status ADD VALUE IF NOT EXISTS 'LOCKED';
