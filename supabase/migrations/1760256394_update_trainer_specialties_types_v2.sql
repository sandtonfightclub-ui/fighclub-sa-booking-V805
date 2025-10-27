-- Migration: update_trainer_specialties_types_v2
-- Created at: 1760256394

-- Drop the existing constraint
ALTER TABLE trainer_specialties DROP CONSTRAINT IF EXISTS trainer_specialties_specialty_type_check;

-- Add new constraint with updated session types
ALTER TABLE trainer_specialties ADD CONSTRAINT trainer_specialties_specialty_type_check 
  CHECK (specialty_type IN ('one_on_one', 'two_on_one', 'group_classes', 'sparring', 'run_club'));;