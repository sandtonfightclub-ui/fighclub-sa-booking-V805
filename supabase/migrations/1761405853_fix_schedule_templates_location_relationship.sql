-- Migration: fix_schedule_templates_location_relationship
-- Created at: 1761405853

-- Step 1: Drop the old foreign key constraint pointing to schedule_locations
ALTER TABLE schedule_templates 
DROP CONSTRAINT IF EXISTS schedule_templates_location_id_fkey;

-- Step 2: Set all existing location_id values to NULL since they reference the wrong table
-- (they currently point to schedule_locations, but we want to use the locations table)
UPDATE schedule_templates 
SET location_id = NULL;

-- Step 3: Add new foreign key constraint pointing to the locations table
ALTER TABLE schedule_templates
ADD CONSTRAINT schedule_templates_location_id_fkey 
FOREIGN KEY (location_id) 
REFERENCES locations(id) 
ON DELETE SET NULL;;