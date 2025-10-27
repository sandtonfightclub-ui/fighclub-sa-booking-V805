-- Migration: fix_is_admin_function
-- Created at: 1760274158


-- Update the is_admin function to check for correct role names
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM user_roles 
    WHERE user_id = auth.uid() 
      AND role_name IN ('head_office_admin', 'branch_admin', 'support_staff', 'finance_staff')
      AND is_active = true
  );
$$ LANGUAGE SQL SECURITY DEFINER;
;