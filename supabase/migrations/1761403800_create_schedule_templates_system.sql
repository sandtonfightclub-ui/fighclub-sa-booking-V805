-- Migration: create_schedule_templates_system
-- Created at: 1761403800

-- Create schedule_locations table
CREATE TABLE IF NOT EXISTS schedule_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  capacity INTEGER NOT NULL DEFAULT 20,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create enum for session types
DO $$ BEGIN
  CREATE TYPE session_type_enum AS ENUM (
    'group_classes',
    'boxing',
    'sparring',
    'open_gym',
    'run_club'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create enum for time intervals
DO $$ BEGIN
  CREATE TYPE time_interval_enum AS ENUM (
    '30min',
    '1hour'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create schedule_templates table
CREATE TABLE IF NOT EXISTS schedule_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_type session_type_enum NOT NULL,
  name TEXT NOT NULL,
  days_of_week TEXT[] NOT NULL DEFAULT '{}',
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  time_interval time_interval_enum NOT NULL DEFAULT '1hour',
  location_id UUID REFERENCES schedule_locations(id) ON DELETE SET NULL,
  capacity INTEGER NOT NULL DEFAULT 20,
  color_hex TEXT NOT NULL DEFAULT '#3B82F6',
  auto_generate BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT valid_days_of_week CHECK (
    days_of_week <@ ARRAY['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  ),
  CONSTRAINT valid_time_range CHECK (end_time > start_time),
  CONSTRAINT valid_color_hex CHECK (color_hex ~* '^#[0-9A-F]{6}$')
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_schedule_templates_session_type ON schedule_templates(session_type);
CREATE INDEX IF NOT EXISTS idx_schedule_templates_location_id ON schedule_templates(location_id);
CREATE INDEX IF NOT EXISTS idx_schedule_templates_is_active ON schedule_templates(is_active);
CREATE INDEX IF NOT EXISTS idx_schedule_templates_auto_generate ON schedule_templates(auto_generate);
CREATE INDEX IF NOT EXISTS idx_schedule_locations_is_active ON schedule_locations(is_active);

-- Enable RLS
ALTER TABLE schedule_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule_templates ENABLE ROW LEVEL SECURITY;

-- RLS Policies for schedule_locations
-- Allow staff to manage locations
CREATE POLICY "Staff can view all locations"
  ON schedule_locations FOR SELECT
  USING (true);

CREATE POLICY "Staff can insert locations"
  ON schedule_locations FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Staff can update locations"
  ON schedule_locations FOR UPDATE
  USING (true);

CREATE POLICY "Staff can delete locations"
  ON schedule_locations FOR DELETE
  USING (true);

-- RLS Policies for schedule_templates
-- Allow staff to manage templates
CREATE POLICY "Staff can view all templates"
  ON schedule_templates FOR SELECT
  USING (true);

CREATE POLICY "Staff can insert templates"
  ON schedule_templates FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Staff can update templates"
  ON schedule_templates FOR UPDATE
  USING (true);

CREATE POLICY "Staff can delete templates"
  ON schedule_templates FOR DELETE
  USING (true);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers to update updated_at column
DROP TRIGGER IF EXISTS update_schedule_locations_updated_at ON schedule_locations;
CREATE TRIGGER update_schedule_locations_updated_at
  BEFORE UPDATE ON schedule_locations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_schedule_templates_updated_at ON schedule_templates;
CREATE TRIGGER update_schedule_templates_updated_at
  BEFORE UPDATE ON schedule_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert seed data for locations
INSERT INTO schedule_locations (name, description, capacity, is_active)
VALUES 
  ('Main Gym', 'Primary training area for group classes and general workouts', 30, true),
  ('Ring Area', 'Boxing ring for sparring and boxing sessions', 12, true),
  ('Cardio Zone', 'Dedicated area for cardio and conditioning work', 20, true),
  ('Outdoor Track', 'Running track and outdoor training area for Run Club', 25, true)
ON CONFLICT DO NOTHING;

-- Insert seed data for schedule templates
INSERT INTO schedule_templates (
  session_type, name, days_of_week, start_time, end_time, 
  time_interval, location_id, capacity, color_hex, auto_generate, is_active
)
SELECT 
  'group_classes', 
  'Morning Group Class',
  ARRAY['monday', 'wednesday', 'friday'],
  '06:00:00',
  '07:00:00',
  '1hour',
  (SELECT id FROM schedule_locations WHERE name = 'Main Gym' LIMIT 1),
  25,
  '#3B82F6',
  true,
  true
WHERE NOT EXISTS (SELECT 1 FROM schedule_templates WHERE name = 'Morning Group Class');

INSERT INTO schedule_templates (
  session_type, name, days_of_week, start_time, end_time, 
  time_interval, location_id, capacity, color_hex, auto_generate, is_active
)
SELECT 
  'boxing', 
  'Boxing Fundamentals',
  ARRAY['tuesday', 'thursday'],
  '18:00:00',
  '19:00:00',
  '1hour',
  (SELECT id FROM schedule_locations WHERE name = 'Ring Area' LIMIT 1),
  12,
  '#EF4444',
  true,
  true
WHERE NOT EXISTS (SELECT 1 FROM schedule_templates WHERE name = 'Boxing Fundamentals');

INSERT INTO schedule_templates (
  session_type, name, days_of_week, start_time, end_time, 
  time_interval, location_id, capacity, color_hex, auto_generate, is_active
)
SELECT 
  'sparring', 
  'Sparring Session',
  ARRAY['saturday'],
  '10:00:00',
  '11:30:00',
  '1hour',
  (SELECT id FROM schedule_locations WHERE name = 'Ring Area' LIMIT 1),
  10,
  '#F59E0B',
  true,
  true
WHERE NOT EXISTS (SELECT 1 FROM schedule_templates WHERE name = 'Sparring Session');

INSERT INTO schedule_templates (
  session_type, name, days_of_week, start_time, end_time, 
  time_interval, location_id, capacity, color_hex, auto_generate, is_active
)
SELECT 
  'open_gym', 
  'Evening Open Gym',
  ARRAY['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
  '17:00:00',
  '21:00:00',
  '1hour',
  (SELECT id FROM schedule_locations WHERE name = 'Main Gym' LIMIT 1),
  30,
  '#10B981',
  false,
  true
WHERE NOT EXISTS (SELECT 1 FROM schedule_templates WHERE name = 'Evening Open Gym');

INSERT INTO schedule_templates (
  session_type, name, days_of_week, start_time, end_time, 
  time_interval, location_id, capacity, color_hex, auto_generate, is_active
)
SELECT 
  'run_club', 
  'Saturday Morning Run Club',
  ARRAY['saturday'],
  '07:00:00',
  '08:00:00',
  '1hour',
  (SELECT id FROM schedule_locations WHERE name = 'Outdoor Track' LIMIT 1),
  25,
  '#8B5CF6',
  true,
  true
WHERE NOT EXISTS (SELECT 1 FROM schedule_templates WHERE name = 'Saturday Morning Run Club');;