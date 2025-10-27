-- Migration: sa_public_holidays_data
-- Created at: 1761294460

-- Insert 2025 South African Public Holidays
INSERT INTO sa_public_holidays (holiday_date, holiday_name, is_fixed_date, month, day, description) VALUES
('2025-01-01', 'New Year''s Day', true, 1, 1, 'First day of the year'),
('2025-03-21', 'Human Rights Day', false, null, null, 'Commemoration of the Sharpeville massacre'),
('2025-04-18', 'Good Friday', false, null, null, 'Friday before Easter Sunday'),
('2025-04-21', 'Family Day', false, null, null, 'Monday after Easter Sunday'),
('2025-04-27', 'Freedom Day', false, null, null, 'First democratic elections in 1994'),
('2025-05-01', 'Workers'' Day', true, 5, 1, 'International Workers'' Day'),
('2025-06-16', 'Youth Day', false, null, null, 'Commemoration of the Soweto uprising'),
('2025-08-09', 'Women''s Day', false, null, null, 'National women''s day'),
('2025-09-24', 'Heritage Day', false, null, null, 'Day to celebrate diverse cultural heritage'),
('2025-12-16', 'Day of Reconciliation', true, 12, 16, 'Promoting unity and reconciliation'),
('2025-12-25', 'Christmas Day', true, 12, 25, 'Christmas Day'),
('2025-12-26', 'Day of Goodwill', true, 12, 26, 'Second day of Christmas')
ON CONFLICT (holiday_date) DO NOTHING;

-- Insert 2026 South African Public Holidays (planning ahead)
INSERT INTO sa_public_holidays (holiday_date, holiday_name, is_fixed_date, month, day, description) VALUES
('2026-01-01', 'New Year''s Day', true, 1, 1, 'First day of the year'),
('2026-03-21', 'Human Rights Day', false, null, null, 'Commemoration of the Sharpeville massacre'),
('2026-04-03', 'Good Friday', false, null, null, 'Friday before Easter Sunday'),
('2026-04-06', 'Family Day', false, null, null, 'Monday after Easter Sunday'),
('2026-04-27', 'Freedom Day', false, null, null, 'First democratic elections in 1994'),
('2026-05-01', 'Workers'' Day', true, 5, 1, 'International Workers'' Day'),
('2026-06-16', 'Youth Day', false, null, null, 'Commemoration of the Soweto uprising'),
('2026-08-09', 'Women''s Day', false, null, null, 'National women''s day'),
('2026-09-24', 'Heritage Day', false, null, null, 'Day to celebrate diverse cultural heritage'),
('2026-12-16', 'Day of Reconciliation', true, 12, 16, 'Promoting unity and reconciliation'),
('2026-12-25', 'Christmas Day', true, 12, 25, 'Christmas Day'),
('2026-12-26', 'Day of Goodwill', true, 12, 26, 'Second day of Christmas')
ON CONFLICT (holiday_date) DO NOTHING;

-- Insert 2024 South African Public Holidays (for current year calculations)
INSERT INTO sa_public_holidays (holiday_date, holiday_name, is_fixed_date, month, day, description) VALUES
('2024-01-01', 'New Year''s Day', true, 1, 1, 'First day of the year'),
('2024-03-21', 'Human Rights Day', false, null, null, 'Commemoration of the Sharpeville massacre'),
('2024-03-29', 'Good Friday', false, null, null, 'Friday before Easter Sunday'),
('2024-04-01', 'Family Day', false, null, null, 'Monday after Easter Sunday'),
('2024-04-27', 'Freedom Day', false, null, null, 'First democratic elections in 1994'),
('2024-05-01', 'Workers'' Day', true, 5, 1, 'International Workers'' Day'),
('2024-06-16', 'Youth Day', false, null, null, 'Commemoration of the Soweto uprising'),
('2024-08-09', 'Women''s Day', false, null, null, 'National women''s day'),
('2024-09-24', 'Heritage Day', false, null, null, 'Day to celebrate diverse cultural heritage'),
('2024-12-16', 'Day of Reconciliation', true, 12, 16, 'Promoting unity and reconciliation'),
('2024-12-25', 'Christmas Day', true, 12, 25, 'Christmas Day'),
('2024-12-26', 'Day of Goodwill', true, 12, 26, 'Second day of Christmas')
ON CONFLICT (holiday_date) DO NOTHING;;