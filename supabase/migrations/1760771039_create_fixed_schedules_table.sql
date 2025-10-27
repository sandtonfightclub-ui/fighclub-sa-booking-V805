-- Migration: create_fixed_schedules_table
-- Created at: 1760771039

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
CREATE INDEX IF NOT EXISTS idx_fixed_schedules_day ON fixed_schedules(day_of_week);;