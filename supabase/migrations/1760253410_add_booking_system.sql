-- Migration: add_booking_system
-- Created at: 1760253410

-- Create session type enum
CREATE TYPE session_type AS ENUM (
  '1_on_1',
  '2_on_1', 
  'group_boxfit',
  'open_gym',
  'yoga',
  'sparring',
  'run_club'
);

-- Create booking status enum
CREATE TYPE booking_status AS ENUM (
  'confirmed',
  'cancelled',
  'completed'
);

-- Create sessions table
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_type session_type NOT NULL,
  trainer_id UUID REFERENCES staff_users(id),
  branch_id UUID REFERENCES locations(id) NOT NULL,
  session_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  max_capacity INTEGER NOT NULL,
  current_bookings INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create bookings table
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES sessions(id) ON DELETE CASCADE NOT NULL,
  member_id UUID NOT NULL,
  duo_partner_id UUID,
  booking_status booking_status DEFAULT 'confirmed',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_sessions_date ON sessions(session_date);
CREATE INDEX idx_sessions_branch ON sessions(branch_id);
CREATE INDEX idx_sessions_trainer ON sessions(trainer_id);
CREATE INDEX idx_bookings_session ON bookings(session_id);
CREATE INDEX idx_bookings_member ON bookings(member_id);

-- Create updated_at trigger function if not exists
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers for updated_at
CREATE TRIGGER update_sessions_updated_at BEFORE UPDATE ON sessions
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON bookings
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to update current_bookings count
CREATE OR REPLACE FUNCTION update_session_bookings_count()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.booking_status = 'confirmed') THEN
    UPDATE sessions SET current_bookings = current_bookings + 1 WHERE id = NEW.session_id;
  ELSIF (TG_OP = 'UPDATE') THEN
    IF (OLD.booking_status = 'confirmed' AND NEW.booking_status != 'confirmed') THEN
      UPDATE sessions SET current_bookings = current_bookings - 1 WHERE id = NEW.session_id;
    ELSIF (OLD.booking_status != 'confirmed' AND NEW.booking_status = 'confirmed') THEN
      UPDATE sessions SET current_bookings = current_bookings + 1 WHERE id = NEW.session_id;
    END IF;
  ELSIF (TG_OP = 'DELETE' AND OLD.booking_status = 'confirmed') THEN
    UPDATE sessions SET current_bookings = current_bookings - 1 WHERE id = OLD.session_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add trigger to automatically update booking counts
CREATE TRIGGER update_bookings_count_trigger
AFTER INSERT OR UPDATE OR DELETE ON bookings
FOR EACH ROW EXECUTE FUNCTION update_session_bookings_count();

-- Enable Row Level Security
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for sessions (allow all authenticated users to read)
CREATE POLICY "Allow all authenticated users to view sessions"
ON sessions FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow staff to manage sessions"
ON sessions FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- RLS Policies for bookings
CREATE POLICY "Allow all authenticated users to view bookings"
ON bookings FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Allow staff to manage bookings"
ON bookings FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);;