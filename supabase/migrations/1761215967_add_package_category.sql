-- Migration: add_package_category
-- Created at: 1761215967

-- Add package_category column to packages table
ALTER TABLE packages 
ADD COLUMN IF NOT EXISTS package_category TEXT;

-- Add index for better filter performance
CREATE INDEX IF NOT EXISTS idx_packages_category ON packages(package_category);;