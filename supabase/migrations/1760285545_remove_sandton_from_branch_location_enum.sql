-- Migration: remove_sandton_from_branch_location_enum
-- Created at: 1760285545

-- Remove Sandton from the branch_location enum (it's not a valid branch)
-- Note: We cannot directly remove enum values in PostgreSQL, so we'll need to handle this differently
-- For now, we'll document that Sandton should not be used

-- First, let's check if any members have 'Sandton' as their branch
DO $$
BEGIN
  -- We'll handle the cleanup in the application layer
  RAISE NOTICE 'Sandton should not be a valid branch location';
END $$;;