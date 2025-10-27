-- Migration: create_trainer_schedules_table
-- Created at: 1760252137


-- Create trainer_schedules table
CREATE TABLE IF NOT EXISTS trainer_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id UUID NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES locations(id),
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CHECK (end_time > start_time),
  CHECK (branch_id = (SELECT branch_id FROM staff_users WHERE id = trainer_id))
);

-- Create indexes
CREATE INDEX idx_trainer_schedules_trainer_id ON trainer_schedules(trainer_id);
CREATE INDEX idx_trainer_schedules_branch_id ON trainer_schedules(branch_id);
CREATE INDEX idx_trainer_schedules_day_of_week ON trainer_schedules(day_of_week);

-- Create trigger for updated_at
CREATE TRIGGER update_trainer_schedules_updated_at
    BEFORE UPDATE ON trainer_schedules
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE trainer_schedules ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Allow authenticated users to read schedules
CREATE POLICY "Allow read access to trainer_schedules" ON trainer_schedules
    FOR SELECT
    TO authenticated
    USING (true);

-- Allow head_office and trainers to manage their own schedules
CREATE POLICY "Allow manage trainer_schedules" ON trainer_schedules
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM staff_users su
            WHERE su.auth_user_id = auth.uid()
            AND (
                su.role = 'head_office'
                OR (su.role = 'trainer' AND su.id = trainer_schedules.trainer_id)
            )
            AND su.is_active = true
        )
    );
;