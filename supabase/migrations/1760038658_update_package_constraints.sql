-- Migration: update_package_constraints
-- Created at: 1760038658

-- Update the type constraint to allow 'premium'
ALTER TABLE packages DROP CONSTRAINT IF EXISTS packages_type_check;
ALTER TABLE packages ADD CONSTRAINT packages_type_check CHECK (type = ANY (ARRAY['normal'::text, 'duo'::text, 'premium'::text]));;