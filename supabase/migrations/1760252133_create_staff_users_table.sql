-- Migration: create_staff_users_table
-- Created at: 1760252133


-- Create enum for staff roles
CREATE TYPE staff_role AS ENUM ('head_office', 'branch_admin', 'trainer');

-- Create staff_users table
CREATE TABLE IF NOT EXISTS staff_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  surname TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  role staff_role NOT NULL,
  branch_id UUID REFERENCES locations(id),
  auth_user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_active BOOLEAN DEFAULT TRUE
);

-- Create index for performance
CREATE INDEX idx_staff_users_email ON staff_users(email);
CREATE INDEX idx_staff_users_role ON staff_users(role);
CREATE INDEX idx_staff_users_branch_id ON staff_users(branch_id);
CREATE INDEX idx_staff_users_auth_user_id ON staff_users(auth_user_id);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_staff_users_updated_at
    BEFORE UPDATE ON staff_users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE staff_users ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Allow authenticated users to read all staff
CREATE POLICY "Allow read access to staff_users" ON staff_users
    FOR SELECT
    TO authenticated
    USING (true);

-- Allow head_office to insert/update/delete staff
CREATE POLICY "Allow head_office full access to staff_users" ON staff_users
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