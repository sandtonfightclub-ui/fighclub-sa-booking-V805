-- Migration: add_multi_role_staff_tables
-- Created at: 1760256093

-- Create staff_roles table for many-to-many relationship between staff and roles
CREATE TABLE IF NOT EXISTS staff_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
  role VARCHAR(50) NOT NULL CHECK (role IN ('head_office', 'branch_admin', 'trainer')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(staff_id, role)
);

-- Create trainer_specialties table for trainer session types
CREATE TABLE IF NOT EXISTS trainer_specialties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
  specialty_type VARCHAR(50) NOT NULL CHECK (specialty_type IN ('boxing', 'kickboxing', 'mma', 'fitness', 'personal_training')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(staff_id, specialty_type)
);

-- Create trainer_work_hours table for trainer availability
CREATE TABLE IF NOT EXISTS trainer_work_hours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_staff_roles_staff_id ON staff_roles(staff_id);
CREATE INDEX IF NOT EXISTS idx_trainer_specialties_staff_id ON trainer_specialties(staff_id);
CREATE INDEX IF NOT EXISTS idx_trainer_work_hours_staff_id ON trainer_work_hours(staff_id);
CREATE INDEX IF NOT EXISTS idx_trainer_work_hours_day ON trainer_work_hours(day_of_week);

-- Enable RLS
ALTER TABLE staff_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE trainer_specialties ENABLE ROW LEVEL SECURITY;
ALTER TABLE trainer_work_hours ENABLE ROW LEVEL SECURITY;

-- RLS Policies for staff_roles
CREATE POLICY "Staff can view all staff roles"
  ON staff_roles FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert staff roles"
  ON staff_roles FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update staff roles"
  ON staff_roles FOR UPDATE
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete staff roles"
  ON staff_roles FOR DELETE
  USING (auth.role() = 'authenticated');

-- RLS Policies for trainer_specialties
CREATE POLICY "Staff can view trainer specialties"
  ON trainer_specialties FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert trainer specialties"
  ON trainer_specialties FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update trainer specialties"
  ON trainer_specialties FOR UPDATE
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete trainer specialties"
  ON trainer_specialties FOR DELETE
  USING (auth.role() = 'authenticated');

-- RLS Policies for trainer_work_hours
CREATE POLICY "Staff can view trainer work hours"
  ON trainer_work_hours FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert trainer work hours"
  ON trainer_work_hours FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update trainer work hours"
  ON trainer_work_hours FOR UPDATE
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete trainer work hours"
  ON trainer_work_hours FOR DELETE
  USING (auth.role() = 'authenticated');;