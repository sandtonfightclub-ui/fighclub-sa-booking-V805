-- Migration: session_booking_allocation_system_v2
-- Created at: 1760700763

-- Complete Session Booking & Allocation Management System
-- Created: 2025-10-17

-- ============================================================
-- PART 1: CREATE REQUIRED TABLES (if not exist)
-- ============================================================

-- Table: trainer_work_hours - Trainer availability schedule
CREATE TABLE IF NOT EXISTS trainer_work_hours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trainer_work_hours_staff ON trainer_work_hours(staff_id);

-- Table: trainer_specialties - Trainer session types they can teach
CREATE TABLE IF NOT EXISTS trainer_specialties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL,
  session_type TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trainer_specialties_staff ON trainer_specialties(staff_id);

-- Table: package_benefits - Session allocations per package
CREATE TABLE IF NOT EXISTS package_benefits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id UUID NOT NULL,
  session_type TEXT NOT NULL,
  allocation_count INTEGER NOT NULL DEFAULT 0,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_package_benefits_package ON package_benefits(package_id);

-- Table: member_benefit_allocations - Monthly allocation tracking per member
CREATE TABLE IF NOT EXISTS member_benefit_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL,
  package_id UUID,
  one_on_one_remaining INTEGER DEFAULT 0,
  two_on_one_remaining INTEGER DEFAULT 0,
  group_classes_remaining INTEGER DEFAULT 0,
  yoga_class_remaining INTEGER DEFAULT 0,
  sparring_remaining INTEGER DEFAULT 0,
  run_club_remaining INTEGER DEFAULT 0,
  open_gym_remaining INTEGER DEFAULT 0,
  last_reset_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(member_id)
);

CREATE INDEX IF NOT EXISTS idx_member_benefit_allocations_member ON member_benefit_allocations(member_id);

-- Update gym_sessions table to add missing fields
ALTER TABLE gym_sessions ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE gym_sessions ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE gym_sessions ADD COLUMN IF NOT EXISTS location_id UUID;

-- Update gym_bookings table to add allocation tracking
ALTER TABLE gym_bookings ADD COLUMN IF NOT EXISTS was_allocated BOOLEAN DEFAULT false;
ALTER TABLE gym_bookings ADD COLUMN IF NOT EXISTS charge_applied DECIMAL(10,2) DEFAULT 0;
ALTER TABLE gym_bookings ADD COLUMN IF NOT EXISTS notes TEXT;

-- Table: invoices - For tracking charges when allocations are exceeded
CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  description TEXT,
  invoice_date DATE DEFAULT CURRENT_DATE,
  due_date DATE,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoices_member ON invoices(member_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);

-- ============================================================
-- PART 2: SESSION GENERATION FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION generate_trainer_sessions(days_ahead INTEGER DEFAULT 30)
RETURNS JSON AS $$
DECLARE
  session_count INTEGER := 0;
  trainer_record RECORD;
  work_hour_record RECORD;
  specialty_record RECORD;
  current_date_iter DATE;
  end_date DATE;
  time_slot TIME;
  session_capacity INTEGER;
  session_name TEXT;
  existing_session_count INTEGER;
BEGIN
  end_date := CURRENT_DATE + days_ahead;
  
  -- Loop through all active trainers
  FOR trainer_record IN 
    SELECT DISTINCT s.id, s.name, s.surname, s.branch_id
    FROM staff_users s
    WHERE s.is_active = true
      AND s.id IN (SELECT staff_id FROM trainer_work_hours WHERE is_active = true)
  LOOP
    
    -- Loop through each work hour entry for this trainer
    FOR work_hour_record IN 
      SELECT day_of_week, start_time, end_time
      FROM trainer_work_hours
      WHERE staff_id = trainer_record.id AND is_active = true
    LOOP
      
      -- Loop through dates from today to end_date
      current_date_iter := CURRENT_DATE;
      WHILE current_date_iter <= end_date LOOP
        
        -- Check if current date matches the day_of_week (0=Sunday, 1=Monday, etc.)
        IF EXTRACT(DOW FROM current_date_iter) = work_hour_record.day_of_week THEN
          
          -- Loop through each trainer's specialties
          FOR specialty_record IN
            SELECT session_type
            FROM trainer_specialties
            WHERE staff_id = trainer_record.id AND is_active = true
          LOOP
            
            -- Generate 1-hour time slots
            time_slot := work_hour_record.start_time;
            WHILE time_slot < work_hour_record.end_time LOOP
              
              -- Set capacity based on session type
              CASE specialty_record.session_type
                WHEN 'one_on_one' THEN session_capacity := 1;
                WHEN 'two_on_one' THEN session_capacity := 1;
                WHEN 'group_boxfit' THEN session_capacity := 25;
                WHEN 'yoga_class' THEN session_capacity := 25;
                WHEN 'sparring' THEN session_capacity := 15;
                WHEN 'run_club' THEN session_capacity := 30;
                WHEN 'open_gym' THEN session_capacity := 50;
                ELSE session_capacity := 10;
              END CASE;
              
              -- Create session name
              session_name := trainer_record.name || ' ' || trainer_record.surname || ' - ' || 
                             REPLACE(specialty_record.session_type, '_', ' ');
              
              -- Check if session already exists
              SELECT COUNT(*) INTO existing_session_count
              FROM gym_sessions
              WHERE trainer_id = trainer_record.id
                AND session_date = current_date_iter
                AND start_time = time_slot
                AND session_type::TEXT = specialty_record.session_type;
              
              -- Only insert if doesn't exist
              IF existing_session_count = 0 THEN
                INSERT INTO gym_sessions (
                  session_type,
                  name,
                  trainer_id,
                  branch_id,
                  location_id,
                  session_date,
                  start_time,
                  end_time,
                  max_capacity,
                  current_bookings,
                  status
                ) VALUES (
                  specialty_record.session_type::gym_session_type,
                  session_name,
                  trainer_record.id,
                  trainer_record.branch_id,
                  trainer_record.branch_id,
                  current_date_iter,
                  time_slot,
                  time_slot + INTERVAL '1 hour',
                  session_capacity,
                  0,
                  'scheduled'
                );
                
                session_count := session_count + 1;
              END IF;
              
              -- Move to next hour
              time_slot := time_slot + INTERVAL '1 hour';
            END LOOP;
          END LOOP;
        END IF;
        
        current_date_iter := current_date_iter + 1;
      END LOOP;
    END LOOP;
  END LOOP;
  
  RETURN json_build_object(
    'success', true,
    'sessions_created', session_count,
    'message', session_count || ' sessions generated for the next ' || days_ahead || ' days'
  );
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- PART 3: MONTHLY ALLOCATION RESET FUNCTION
-- ============================================================

CREATE OR REPLACE FUNCTION reset_monthly_allocations()
RETURNS JSON AS $$
DECLARE
  member_record RECORD;
  benefit_record RECORD;
  reset_count INTEGER := 0;
  allocation_updates JSON;
BEGIN
  -- Loop through all members
  FOR member_record IN
    SELECT m.member_id, m.package_id
    FROM members m
    WHERE m.membership_status = 'active'
      AND m.package_id IS NOT NULL
  LOOP
    
    -- Check if member needs reset (last_reset_date not in current month)
    IF NOT EXISTS (
      SELECT 1 FROM member_benefit_allocations
      WHERE member_id = member_record.member_id
        AND EXTRACT(MONTH FROM last_reset_date) = EXTRACT(MONTH FROM CURRENT_DATE)
        AND EXTRACT(YEAR FROM last_reset_date) = EXTRACT(YEAR FROM CURRENT_DATE)
    ) THEN
      
      -- Build allocation updates based on package benefits
      allocation_updates := json_build_object(
        'one_on_one_remaining', COALESCE((SELECT allocation_count FROM package_benefits WHERE package_id = member_record.package_id AND session_type = 'one_on_one'), 0),
        'two_on_one_remaining', COALESCE((SELECT allocation_count FROM package_benefits WHERE package_id = member_record.package_id AND session_type = 'two_on_one'), 0),
        'group_classes_remaining', COALESCE((SELECT allocation_count FROM package_benefits WHERE package_id = member_record.package_id AND session_type = 'group_boxfit'), 0),
        'yoga_class_remaining', COALESCE((SELECT allocation_count FROM package_benefits WHERE package_id = member_record.package_id AND session_type = 'yoga_class'), 0),
        'sparring_remaining', COALESCE((SELECT allocation_count FROM package_benefits WHERE package_id = member_record.package_id AND session_type = 'sparring'), 0),
        'run_club_remaining', COALESCE((SELECT allocation_count FROM package_benefits WHERE package_id = member_record.package_id AND session_type = 'run_club'), 0),
        'open_gym_remaining', COALESCE((SELECT allocation_count FROM package_benefits WHERE package_id = member_record.package_id AND session_type = 'open_gym'), 0)
      );
      
      -- Insert or update member benefit allocations
      INSERT INTO member_benefit_allocations (
        member_id,
        package_id,
        one_on_one_remaining,
        two_on_one_remaining,
        group_classes_remaining,
        yoga_class_remaining,
        sparring_remaining,
        run_club_remaining,
        open_gym_remaining,
        last_reset_date
      ) VALUES (
        member_record.member_id,
        member_record.package_id,
        (allocation_updates->>'one_on_one_remaining')::INTEGER,
        (allocation_updates->>'two_on_one_remaining')::INTEGER,
        (allocation_updates->>'group_classes_remaining')::INTEGER,
        (allocation_updates->>'yoga_class_remaining')::INTEGER,
        (allocation_updates->>'sparring_remaining')::INTEGER,
        (allocation_updates->>'run_club_remaining')::INTEGER,
        (allocation_updates->>'open_gym_remaining')::INTEGER,
        CURRENT_DATE
      )
      ON CONFLICT (member_id) DO UPDATE SET
        one_on_one_remaining = EXCLUDED.one_on_one_remaining,
        two_on_one_remaining = EXCLUDED.two_on_one_remaining,
        group_classes_remaining = EXCLUDED.group_classes_remaining,
        yoga_class_remaining = EXCLUDED.yoga_class_remaining,
        sparring_remaining = EXCLUDED.sparring_remaining,
        run_club_remaining = EXCLUDED.run_club_remaining,
        open_gym_remaining = EXCLUDED.open_gym_remaining,
        last_reset_date = CURRENT_DATE,
        updated_at = NOW();
      
      reset_count := reset_count + 1;
    END IF;
  END LOOP;
  
  RETURN json_build_object(
    'success', true,
    'members_reset', reset_count,
    'message', reset_count || ' member allocations have been reset'
  );
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- PART 4: RLS POLICIES
-- ============================================================

ALTER TABLE trainer_work_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE trainer_specialties ENABLE ROW LEVEL SECURITY;
ALTER TABLE package_benefits ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_benefit_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow authenticated read" ON trainer_work_hours;
DROP POLICY IF EXISTS "Allow authenticated read" ON trainer_specialties;
DROP POLICY IF EXISTS "Allow authenticated read" ON package_benefits;
DROP POLICY IF EXISTS "Allow authenticated read" ON member_benefit_allocations;
DROP POLICY IF EXISTS "Allow authenticated read" ON invoices;
DROP POLICY IF EXISTS "Allow staff manage" ON trainer_work_hours;
DROP POLICY IF EXISTS "Allow staff manage" ON trainer_specialties;
DROP POLICY IF EXISTS "Allow staff manage" ON package_benefits;
DROP POLICY IF EXISTS "Allow staff manage" ON member_benefit_allocations;
DROP POLICY IF EXISTS "Allow staff manage" ON invoices;

-- Create new policies
CREATE POLICY "Allow authenticated read" ON trainer_work_hours FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated read" ON trainer_specialties FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated read" ON package_benefits FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated read" ON member_benefit_allocations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated read" ON invoices FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow staff manage" ON trainer_work_hours FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow staff manage" ON trainer_specialties FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow staff manage" ON package_benefits FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow staff manage" ON member_benefit_allocations FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow staff manage" ON invoices FOR ALL TO authenticated USING (true) WITH CHECK (true);;