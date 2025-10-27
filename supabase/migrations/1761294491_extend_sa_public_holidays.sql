-- Migration: extend_sa_public_holidays
-- Created at: 1761294491

-- Add missing columns to sa_public_holidays table
ALTER TABLE sa_public_holidays 
ADD COLUMN IF NOT EXISTS holiday_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS is_fixed_date BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS month INTEGER,
ADD COLUMN IF NOT EXISTS day INTEGER,
ADD COLUMN IF NOT EXISTS description TEXT,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Update existing records to use the new column names and add missing data
UPDATE sa_public_holidays 
SET 
  holiday_name = name,
  is_fixed_date = CASE 
    WHEN date IN ('2025-01-01', '2025-05-01', '2025-12-16', '2025-12-25', '2025-12-26') THEN true
    ELSE false
  END,
  month = EXTRACT(month FROM date),
  day = EXTRACT(day FROM date),
  description = name
WHERE holiday_name IS NULL;

-- Insert 2024 South African Public Holidays
INSERT INTO sa_public_holidays (date, name, holiday_name, is_fixed_date, month, day, description) VALUES
('2024-01-01', 'New Years Day', 'New Year''s Day', true, 1, 1, 'First day of the year'),
('2024-03-21', 'Human Rights Day', 'Human Rights Day', false, null, null, 'Commemoration of the Sharpeville massacre'),
('2024-03-29', 'Good Friday', 'Good Friday', false, null, null, 'Friday before Easter Sunday'),
('2024-04-01', 'Family Day', 'Family Day', false, null, null, 'Monday after Easter Sunday'),
('2024-04-27', 'Freedom Day', 'Freedom Day', false, null, null, 'First democratic elections in 1994'),
('2024-05-01', 'Workers Day', 'Workers'' Day', true, 5, 1, 'International Workers'' Day'),
('2024-06-16', 'Youth Day', 'Youth Day', false, null, null, 'Commemoration of the Soweto uprising'),
('2024-08-09', 'Womens Day', 'Women''s Day', false, null, null, 'National women''s day'),
('2024-09-24', 'Heritage Day', 'Heritage Day', false, null, null, 'Day to celebrate diverse cultural heritage'),
('2024-12-16', 'Day of Reconciliation', 'Day of Reconciliation', true, 12, 16, 'Promoting unity and reconciliation'),
('2024-12-25', 'Christmas Day', 'Christmas Day', true, 12, 25, 'Christmas Day'),
('2024-12-26', 'Day of Goodwill', 'Day of Goodwill', true, 12, 26, 'Second day of Christmas')
ON CONFLICT (date) DO NOTHING;

-- Insert 2026 South African Public Holidays (planning ahead)
INSERT INTO sa_public_holidays (date, name, holiday_name, is_fixed_date, month, day, description) VALUES
('2026-01-01', 'New Years Day', 'New Year''s Day', true, 1, 1, 'First day of the year'),
('2026-03-21', 'Human Rights Day', 'Human Rights Day', false, null, null, 'Commemoration of the Sharpeville massacre'),
('2026-04-03', 'Good Friday', 'Good Friday', false, null, null, 'Friday before Easter Sunday'),
('2026-04-06', 'Family Day', 'Family Day', false, null, null, 'Monday after Easter Sunday'),
('2026-04-27', 'Freedom Day', 'Freedom Day', false, null, null, 'First democratic elections in 1994'),
('2026-05-01', 'Workers Day', 'Workers'' Day', true, 5, 1, 'International Workers'' Day'),
('2026-06-16', 'Youth Day', 'Youth Day', false, null, null, 'Commemoration of the Soweto uprising'),
('2026-08-09', 'Womens Day', 'Women''s Day', false, null, null, 'National women''s day'),
('2026-09-24', 'Heritage Day', 'Heritage Day', false, null, null, 'Day to celebrate diverse cultural heritage'),
('2026-12-16', 'Day of Reconciliation', 'Day of Reconciliation', true, 12, 16, 'Promoting unity and reconciliation'),
('2026-12-25', 'Christmas Day', 'Christmas Day', true, 12, 25, 'Christmas Day'),
('2026-12-26', 'Day of Goodwill', 'Day of Goodwill', true, 12, 26, 'Second day of Christmas')
ON CONFLICT (date) DO NOTHING;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_sa_public_holidays_date ON sa_public_holidays(date);
CREATE INDEX IF NOT EXISTS idx_sa_public_holidays_month_day ON sa_public_holidays(month, day) WHERE is_fixed_date = true;

-- Function to check if a date is a business day (excludes Sundays and holidays)
CREATE OR REPLACE FUNCTION is_business_day(check_date DATE)
RETURNS BOOLEAN AS $$
BEGIN
  -- Exclude Sundays (day 0) and public holidays
  RETURN (
    EXTRACT(dow FROM check_date) != 0 AND
    NOT EXISTS (
      SELECT 1 FROM sa_public_holidays
      WHERE date = check_date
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