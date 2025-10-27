-- Migration: sa_public_holidays
-- Created at: 1761294443

-- South African Public Holidays Table
-- Stores SA public holidays for business day calculations

CREATE TABLE IF NOT EXISTS sa_public_holidays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  holiday_date DATE NOT NULL UNIQUE,
  holiday_name VARCHAR(255) NOT NULL,
  is_fixed_date BOOLEAN DEFAULT false, -- true for holidays like Christmas, false for holidays that change date yearly
  month INTEGER, -- 1-12 for fixed holidays
  day INTEGER, -- 1-31 for fixed holidays
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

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
('2025-12-26', 'Day of Goodwill', true, 12, 26, 'Second day of Christmas');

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
('2026-12-26', 'Day of Goodwill', true, 12, 26, 'Second day of Christmas');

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
('2024-12-26', 'Day of Goodwill', true, 12, 26, 'Second day of Christmas');

-- Indexes for performance
CREATE INDEX idx_sa_public_holidays_date ON sa_public_holidays(holiday_date);
CREATE INDEX idx_sa_public_holidays_month_day ON sa_public_holidays(month, day) WHERE is_fixed_date = true;

-- RLS Policies (read-only for most users, service role can modify)
ALTER TABLE sa_public_holidays ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read holidays (needed for business day calculations)
CREATE POLICY "All users can read public holidays"
  ON sa_public_holidays FOR SELECT
  TO authenticated
  USING (true);

-- Service role full access
CREATE POLICY "Service role full access on holidays"
  ON sa_public_holidays FOR ALL
  USING (auth.jwt()->>'role' = 'service_role');

-- Function to check if a date is a business day (excludes Sundays and holidays)
CREATE OR REPLACE FUNCTION is_business_day(check_date DATE)
RETURNS BOOLEAN AS $$
BEGIN
  -- Exclude Sundays (day 0) and public holidays
  RETURN (
    EXTRACT(dow FROM check_date) != 0 AND
    NOT EXISTS (
      SELECT 1 FROM sa_public_holidays
      WHERE holiday_date = check_date
    )
  );
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to calculate processing date (3 days before due date, excluding weekends and holidays)
CREATE OR REPLACE FUNCTION calculate_processing_date(due_date DATE)
RETURNS DATE AS $$
DECLARE
  processing_date DATE;
  days_back INTEGER := 3; -- 3-day safety buffer
  current_date DATE;
  business_days_count INTEGER := 0;
BEGIN
  current_date := due_date - INTERVAL '1 day';
  
  -- Find a date that gives us 3 business days before due date
  WHILE business_days_count < days_back LOOP
    IF is_business_day(current_date) THEN
      business_days_count := business_days_count + 1;
    END IF;
    
    IF business_days_count >= days_back THEN
      processing_date := current_date;
      EXIT;
    END IF;
    
    current_date := current_date - INTERVAL '1 day';
  END LOOP;
  
  RETURN processing_date;
END;
$$ LANGUAGE plpgsql IMMUTABLE;;