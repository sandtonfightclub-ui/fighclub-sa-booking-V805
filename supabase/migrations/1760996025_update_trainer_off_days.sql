-- Migration: update_trainer_off_days
-- Created at: 1760996025

-- Update trainer_off_days table to support date ranges
ALTER TABLE trainer_off_days
  DROP COLUMN IF EXISTS off_date CASCADE;

ALTER TABLE trainer_off_days
  ADD COLUMN IF NOT EXISTS from_date DATE NOT NULL DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS to_date DATE NOT NULL DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS recurrence_type TEXT CHECK (recurrence_type IN ('weekly', 'monthly', 'none')) DEFAULT 'none';

-- Add constraint to ensure to_date is not before from_date
ALTER TABLE trainer_off_days
  ADD CONSTRAINT check_date_range CHECK (to_date >= from_date);

COMMENT ON COLUMN trainer_off_days.from_date IS 'Start date of unavailability period';
COMMENT ON COLUMN trainer_off_days.to_date IS 'End date of unavailability period';
COMMENT ON COLUMN trainer_off_days.is_recurring IS 'If true, this unavailability repeats based on recurrence_type';;