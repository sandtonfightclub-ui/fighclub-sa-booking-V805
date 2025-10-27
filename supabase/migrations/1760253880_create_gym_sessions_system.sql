-- Migration: create_gym_sessions_system
-- Created at: 1760253880

-- Create session type enum if not exists
DO $$ BEGIN
    CREATE TYPE gym_session_type AS ENUM (
      'one_on_one',
      'two_on_one', 
      'group_boxfit',
      'open_gym',
      'yoga',
      'sparring',
      'run_club'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create booking status enum if not exists
DO $$ BEGIN
    CREATE TYPE gym_booking_status AS ENUM (
      'confirmed',
      'cancelled',
      'completed',
      'no_show'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create gym_sessions table for class/training sessions
CREATE TABLE IF NOT EXISTS gym_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_type gym_session_type NOT NULL,
  trainer_id UUID REFERENCES staff_users(id),
  branch_id UUID REFERENCES locations(id) NOT NULL,
  session_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  max_capacity INTEGER NOT NULL,
  current_bookings INTEGER DEFAULT 0,
  status TEXT DEFAULT 'scheduled',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create gym_bookings table
CREATE TABLE IF NOT EXISTS gym_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES gym_sessions(id) ON DELETE CASCADE NOT NULL,
  member_id UUID NOT NULL,
  duo_partner_id UUID,
  booking_status gym_booking_status DEFAULT 'confirmed',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create member_benefit_usage table
CREATE TABLE IF NOT EXISTS member_benefit_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL,
  package_id UUID REFERENCES packages(id),
  benefit_type TEXT NOT NULL,
  total_allocated INTEGER NOT NULL,
  used_count INTEGER DEFAULT 0,
  reset_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create trainer_commissions table
CREATE TABLE IF NOT EXISTS trainer_commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES staff_users(id) NOT NULL,
  commission_rate DECIMAL(10,2),
  total_earned DECIMAL(10,2) DEFAULT 0,
  period_start DATE,
  period_end DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create staff_roles table for multi-role support
CREATE TABLE IF NOT EXISTS staff_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES staff_users(id) NOT NULL,
  role TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(staff_id, role)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_gym_sessions_date ON gym_sessions(session_date);
CREATE INDEX IF NOT EXISTS idx_gym_sessions_branch ON gym_sessions(branch_id);
CREATE INDEX IF NOT EXISTS idx_gym_sessions_trainer ON gym_sessions(trainer_id);
CREATE INDEX IF NOT EXISTS idx_gym_bookings_session ON gym_bookings(session_id);
CREATE INDEX IF NOT EXISTS idx_gym_bookings_member ON gym_bookings(member_id);
CREATE INDEX IF NOT EXISTS idx_member_benefit_usage_member ON member_benefit_usage(member_id);
CREATE INDEX IF NOT EXISTS idx_staff_roles_staff ON staff_roles(staff_id);

-- Add triggers for updated_at
CREATE TRIGGER update_gym_sessions_updated_at BEFORE UPDATE ON gym_sessions
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_gym_bookings_updated_at BEFORE UPDATE ON gym_bookings
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_member_benefit_usage_updated_at BEFORE UPDATE ON member_benefit_usage
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_trainer_commissions_updated_at BEFORE UPDATE ON trainer_commissions
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to update gym session bookings count
CREATE OR REPLACE FUNCTION update_gym_session_bookings_count()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.booking_status = 'confirmed') THEN
    UPDATE gym_sessions SET current_bookings = current_bookings + 1 WHERE id = NEW.session_id;
  ELSIF (TG_OP = 'UPDATE') THEN
    IF (OLD.booking_status = 'confirmed' AND NEW.booking_status != 'confirmed') THEN
      UPDATE gym_sessions SET current_bookings = current_bookings - 1 WHERE id = NEW.session_id;
    ELSIF (OLD.booking_status != 'confirmed' AND NEW.booking_status = 'confirmed') THEN
      UPDATE gym_sessions SET current_bookings = current_bookings + 1 WHERE id = NEW.session_id;
    END IF;
  ELSIF (TG_OP = 'DELETE' AND OLD.booking_status = 'confirmed') THEN
    UPDATE gym_sessions SET current_bookings = current_bookings - 1 WHERE id = OLD.session_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add trigger to automatically update booking counts
DROP TRIGGER IF EXISTS update_gym_bookings_count_trigger ON gym_bookings;
CREATE TRIGGER update_gym_bookings_count_trigger
AFTER INSERT OR UPDATE OR DELETE ON gym_bookings
FOR EACH ROW EXECUTE FUNCTION update_gym_session_bookings_count();

-- Enable Row Level Security
ALTER TABLE gym_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE gym_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_benefit_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE trainer_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_roles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for gym_sessions
CREATE POLICY "Allow all authenticated users to view gym sessions"
ON gym_sessions FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow staff to manage gym sessions"
ON gym_sessions FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- RLS Policies for gym_bookings
CREATE POLICY "Allow all authenticated users to view gym bookings"
ON gym_bookings FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow staff to manage gym bookings"
ON gym_bookings FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- RLS Policies for member_benefit_usage
CREATE POLICY "Allow members to view their own benefit usage"
ON member_benefit_usage FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow staff to manage benefit usage"
ON member_benefit_usage FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- RLS Policies for trainer_commissions
CREATE POLICY "Allow authenticated users to view commissions"
ON trainer_commissions FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow staff to manage commissions"
ON trainer_commissions FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- RLS Policies for staff_roles
CREATE POLICY "Allow authenticated users to view staff roles"
ON staff_roles FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow staff to manage roles"
ON staff_roles FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);;