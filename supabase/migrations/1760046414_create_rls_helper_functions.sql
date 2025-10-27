-- Migration: create_rls_helper_functions
-- Created at: 1760046414

-- Helper function to check if current user is an admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM user_roles 
    WHERE user_id = auth.uid() 
      AND role_name IN ('admin', 'super_admin', 'manager')
      AND is_active = true
  );
$$;

-- Helper function to check if current user is staff (admin or coach)
CREATE OR REPLACE FUNCTION is_staff()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM user_roles 
    WHERE user_id = auth.uid() 
      AND role_name IN ('admin', 'super_admin', 'manager', 'coach', 'trainer')
      AND is_active = true
  );
$$;

-- Helper function to get member ID for current user
CREATE OR REPLACE FUNCTION get_member_id()
RETURNS UUID
LANGUAGE SQL
SECURITY DEFINER
AS $$
  SELECT id 
  FROM members 
  WHERE user_id = auth.uid()
  LIMIT 1;
$$;;