-- Migration: add_sessions_per_week_to_packages
-- Created at: 1761217559


-- Add sessions_per_week column for 1-on-1 and 2-on-1 packages
ALTER TABLE packages 
ADD COLUMN IF NOT EXISTS sessions_per_week INTEGER DEFAULT NULL;

COMMENT ON COLUMN packages.sessions_per_week IS 'Number of sessions per week (only for 1 on 1 and 2 on 1 packages)';
;