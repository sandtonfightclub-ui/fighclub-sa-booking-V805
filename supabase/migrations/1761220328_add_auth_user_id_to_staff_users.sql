-- Migration: add_auth_user_id_to_staff_users
-- Created at: 1761220328


-- Add auth_user_id column to staff_users to link with Supabase Auth
ALTER TABLE staff_users 
ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id);

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_staff_users_auth_user_id ON staff_users(auth_user_id);

COMMENT ON COLUMN staff_users.auth_user_id IS 'Link to Supabase Auth user account';
;