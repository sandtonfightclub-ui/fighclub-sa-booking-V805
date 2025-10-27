-- Migration: add_supabase_auth_to_admin_users
-- Created at: 1760474578

-- Add auth_user_id column to link with Supabase Auth
ALTER TABLE admin_users 
ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_admin_users_auth_user_id ON admin_users(auth_user_id);

-- Create a function to sync user metadata when admin role changes
CREATE OR REPLACE FUNCTION sync_admin_user_metadata()
RETURNS TRIGGER AS $$
BEGIN
  -- Only update if auth_user_id exists
  IF NEW.auth_user_id IS NOT NULL THEN
    -- Update user metadata in auth.users
    UPDATE auth.users
    SET raw_user_meta_data = jsonb_build_object(
      'role', NEW.role,
      'first_name', NEW.first_name,
      'last_name', NEW.last_name,
      'location_id', NEW.location_id,
      'is_support_agent', NEW.is_support_agent,
      'admin_user_id', NEW.id
    )
    WHERE id = NEW.auth_user_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to auto-sync metadata
DROP TRIGGER IF EXISTS trigger_sync_admin_metadata ON admin_users;
CREATE TRIGGER trigger_sync_admin_metadata
  AFTER INSERT OR UPDATE OF role, first_name, last_name, location_id, is_support_agent
  ON admin_users
  FOR EACH ROW
  EXECUTE FUNCTION sync_admin_user_metadata();;