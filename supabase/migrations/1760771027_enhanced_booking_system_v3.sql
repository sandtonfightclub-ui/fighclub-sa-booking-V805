-- Migration: enhanced_booking_system_v3
-- Created at: 1760771027

-- Enhanced Booking System - Fix and Enhance (v3)
-- Created: 2025-10-18

-- Create fixed_schedules table
CREATE TABLE IF NOT EXISTS fixed_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_type TEXT NOT NULL,
  name TEXT NOT NULL,
  location_id UUID REFERENCES locations(id),
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time TIME NOT NULL,
  max_capacity INTEGER NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fixed_schedules_location ON fixed_schedules(location_id);
CREATE INDEX IF NOT EXISTS idx_fixed_schedules_day ON fixed_schedules(day_of_week);

-- Add attendance tracking to gym_bookings
ALTER TABLE gym_bookings ADD COLUMN IF NOT EXISTS attended BOOLEAN DEFAULT false;
ALTER TABLE gym_bookings ADD COLUMN IF NOT EXISTS attendance_time TIMESTAMPTZ;
ALTER TABLE gym_bookings ADD COLUMN IF NOT EXISTS booked_by_staff_id UUID REFERENCES staff_users(id);

-- Update existing session_pricing data
INSERT INTO session_pricing (session_type, price, package_discount, is_active) VALUES
  ('one_on_one', 250.00, 0, true),
  ('two_on_one', 150.00, 0, true),
  ('group_boxfit', 100.00, 0, true),
  ('yoga', 100.00, 0, true),
  ('sparring', 100.00, 0, true),
  ('run_club', 80.00, 0, true),
  ('open_gym', 50.00, 0, true)
ON CONFLICT (session_type) DO UPDATE SET 
  price = EXCLUDED.price,
  is_active = EXCLUDED.is_active,
  updated_at = NOW();;