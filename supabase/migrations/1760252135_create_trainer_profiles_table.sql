-- Migration: create_trainer_profiles_table
-- Created at: 1760252135


-- Create trainer_profiles table for trainer-specific data
CREATE TABLE IF NOT EXISTS trainer_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
  can_do_one_on_one BOOLEAN DEFAULT TRUE,
  can_do_two_on_one BOOLEAN DEFAULT TRUE,
  can_do_group_classes BOOLEAN DEFAULT TRUE,
  can_do_sparring BOOLEAN DEFAULT TRUE,
  can_do_run_club BOOLEAN DEFAULT TRUE,
  can_do_open_gym BOOLEAN DEFAULT FALSE,
  can_do_yoga BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(staff_id)
);

-- Create index
CREATE INDEX idx_trainer_profiles_staff_id ON trainer_profiles(staff_id);

-- Create trigger for updated_at
CREATE TRIGGER update_trainer_profiles_updated_at
    BEFORE UPDATE ON trainer_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE trainer_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Allow authenticated users to read trainer profiles
CREATE POLICY "Allow read access to trainer_profiles" ON trainer_profiles
    FOR SELECT
    TO authenticated
    USING (true);

-- Allow head_office to manage trainer profiles
CREATE POLICY "Allow head_office to manage trainer_profiles" ON trainer_profiles
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM staff_users su
            WHERE su.auth_user_id = auth.uid()
            AND su.role = 'head_office'
            AND su.is_active = true
        )
    );
;