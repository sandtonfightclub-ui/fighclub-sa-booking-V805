-- Migration: fix_public_holidays_table
-- Created at: 1760996017

-- Fix public holidays table to add missing columns
ALTER TABLE public_holidays
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS affects_all_clubs BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS affected_clubs UUID[] DEFAULT NULL;

-- Add comment for clarity
COMMENT ON COLUMN public_holidays.affected_clubs IS 'Array of location IDs affected by this holiday. NULL means all clubs if affects_all_clubs is true';
COMMENT ON COLUMN public_holidays.affects_all_clubs IS 'If true, holiday applies to all locations. If false, only applies to locations in affected_clubs array';;