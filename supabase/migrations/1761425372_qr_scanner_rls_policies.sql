-- Migration: qr_scanner_rls_policies
-- Created at: 1761425372

-- Enable RLS on all tables
ALTER TABLE daily_qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_attendance_stats ENABLE ROW LEVEL SECURITY;

-- Daily QR Codes Policies
CREATE POLICY "Allow edge function and staff to manage qr codes" ON daily_qr_codes
  FOR ALL USING (auth.role() IN ('anon', 'service_role'));

-- Attendance Logs Policies
CREATE POLICY "Allow edge function and staff to create attendance logs" ON attendance_logs
  FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));

CREATE POLICY "Allow staff to view attendance logs" ON attendance_logs
  FOR SELECT USING (auth.role() IN ('anon', 'service_role'));

-- Member Attendance Stats Policies
CREATE POLICY "Allow edge function and staff to manage stats" ON member_attendance_stats
  FOR ALL USING (auth.role() IN ('anon', 'service_role'));

-- Create indexes for performance
CREATE INDEX idx_daily_qr_codes_member_date ON daily_qr_codes(member_id, valid_date);
CREATE INDEX idx_daily_qr_codes_qr_data ON daily_qr_codes(qr_code_data);
CREATE INDEX idx_attendance_logs_member ON attendance_logs(member_id, scan_timestamp);
CREATE INDEX idx_attendance_stats_member_month ON member_attendance_stats(member_id, year, month);;