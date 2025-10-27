-- Migration: add_staff_password_auth
-- Created at: 1760996042

-- Add password field for staff authentication
-- Note: Passwords should be hashed using bcrypt or similar before storing
ALTER TABLE staff_users
  ADD COLUMN IF NOT EXISTS password_hash TEXT,
  ADD COLUMN IF NOT EXISTS last_login TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS password_reset_token TEXT,
  ADD COLUMN IF NOT EXISTS password_reset_expires TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS login_attempts INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS account_locked_until TIMESTAMP WITH TIME ZONE;

COMMENT ON COLUMN staff_users.password_hash IS 'Bcrypt hashed password for staff login';
COMMENT ON COLUMN staff_users.last_login IS 'Timestamp of last successful login';
COMMENT ON COLUMN staff_users.login_attempts IS 'Number of failed login attempts';
COMMENT ON COLUMN staff_users.account_locked_until IS 'Timestamp until which account is locked after too many failed attempts';;