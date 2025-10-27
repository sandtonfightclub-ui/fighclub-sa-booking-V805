-- Migration: enhanced_booking_system_v2
-- Created at: 1760771015

-- Enhanced Booking System - Fix and Enhance (v2)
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

-- Update existing session_pricing data (table already exists)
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
  updated_at = NOW();

-- Enhanced session generation function
CREATE OR REPLACE FUNCTION generate_all_sessions(days_ahead INTEGER DEFAULT 30)
RETURNS JSON AS $$
DECLARE
  trainer_session_count INTEGER := 0;
  fixed_session_count INTEGER := 0;
  trainer_record RECORD;
  work_hour_record RECORD;
  specialty_record RECORD;
  fixed_schedule_record RECORD;
  current_date_iter DATE;
  end_date DATE;
  time_slot TIME;
  session_capacity INTEGER;
  session_name TEXT;
  existing_session_count INTEGER;
BEGIN
  end_date := CURRENT_DATE + days_ahead;
  
  FOR trainer_record IN 
    SELECT DISTINCT s.id, s.name, s.surname, s.branch_id
    FROM staff_users s
    WHERE s.is_active = true
      AND s.id IN (SELECT staff_id FROM trainer_work_hours WHERE is_active = true)
  LOOP
    FOR work_hour_record IN 
      SELECT day_of_week, start_time, end_time
      FROM trainer_work_hours
      WHERE staff_id = trainer_record.id AND is_active = true
    LOOP
      current_date_iter := CURRENT_DATE;
      WHILE current_date_iter <= end_date LOOP
        IF EXTRACT(DOW FROM current_date_iter) = work_hour_record.day_of_week THEN
          FOR specialty_record IN
            SELECT session_type
            FROM trainer_specialties
            WHERE staff_id = trainer_record.id AND is_active = true
          LOOP
            time_slot := work_hour_record.start_time;
            WHILE time_slot < work_hour_record.end_time LOOP
              CASE specialty_record.session_type
                WHEN 'one_on_one' THEN session_capacity := 1;
                WHEN 'two_on_one' THEN session_capacity := 1;
                WHEN 'group_boxfit' THEN session_capacity := 25;
                WHEN 'yoga' THEN session_capacity := 25;
                WHEN 'sparring' THEN session_capacity := 25;
                WHEN 'run_club' THEN session_capacity := 25;
                WHEN 'open_gym' THEN session_capacity := 10;
                ELSE session_capacity := 10;
              END CASE;
              
              session_name := trainer_record.name || ' ' || trainer_record.surname || ' - ' || 
                             REPLACE(INITCAP(specialty_record.session_type), '_', ' ');
              
              SELECT COUNT(*) INTO existing_session_count
              FROM gym_sessions
              WHERE trainer_id = trainer_record.id
                AND session_date = current_date_iter
                AND start_time = time_slot
                AND session_type::TEXT = specialty_record.session_type;
              
              IF existing_session_count = 0 THEN
                INSERT INTO gym_sessions (
                  session_type, name, trainer_id, branch_id, location_id,
                  session_date, start_time, end_time, max_capacity, current_bookings, status
                ) VALUES (
                  specialty_record.session_type::gym_session_type, session_name, trainer_record.id,
                  trainer_record.branch_id, trainer_record.branch_id, current_date_iter,
                  time_slot, time_slot + INTERVAL '1 hour', session_capacity, 0, 'scheduled'
                );
                trainer_session_count := trainer_session_count + 1;
              END IF;
              time_slot := time_slot + INTERVAL '1 hour';
            END LOOP;
          END LOOP;
        END IF;
        current_date_iter := current_date_iter + 1;
      END LOOP;
    END LOOP;
  END LOOP;
  
  FOR fixed_schedule_record IN
    SELECT id, session_type, name, location_id, day_of_week, start_time, max_capacity
    FROM fixed_schedules WHERE is_active = true
  LOOP
    current_date_iter := CURRENT_DATE;
    WHILE current_date_iter <= end_date LOOP
      IF EXTRACT(DOW FROM current_date_iter) = fixed_schedule_record.day_of_week THEN
        SELECT COUNT(*) INTO existing_session_count
        FROM gym_sessions
        WHERE location_id = fixed_schedule_record.location_id
          AND session_date = current_date_iter
          AND start_time = fixed_schedule_record.start_time
          AND session_type::TEXT = fixed_schedule_record.session_type
          AND trainer_id IS NULL;
        
        IF existing_session_count = 0 THEN
          INSERT INTO gym_sessions (
            session_type, name, trainer_id, branch_id, location_id,
            session_date, start_time, end_time, max_capacity, current_bookings, status
          ) VALUES (
            fixed_schedule_record.session_type::gym_session_type, fixed_schedule_record.name,
            NULL, fixed_schedule_record.location_id, fixed_schedule_record.location_id,
            current_date_iter, fixed_schedule_record.start_time,
            fixed_schedule_record.start_time + INTERVAL '1 hour',
            fixed_schedule_record.max_capacity, 0, 'scheduled'
          );
          fixed_session_count := fixed_session_count + 1;
        END IF;
      END IF;
      current_date_iter := current_date_iter + 1;
    END LOOP;
  END LOOP;
  
  RETURN json_build_object(
    'success', true,
    'trainer_sessions_created', trainer_session_count,
    'fixed_sessions_created', fixed_session_count,
    'total_sessions', trainer_session_count + fixed_session_count,
    'message', (trainer_session_count + fixed_session_count) || ' sessions generated for the next ' || days_ahead || ' days'
  );
END;
$$ LANGUAGE plpgsql;

ALTER TABLE fixed_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "Allow authenticated read" ON fixed_schedules FOR SELECT TO authenticated USING (true);
CREATE POLICY IF NOT EXISTS "Allow staff manage" ON fixed_schedules FOR ALL TO authenticated USING (true) WITH CHECK (true);;