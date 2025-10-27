-- Migration: add_sandton_to_branch_location_enum
-- Created at: 1760285459

-- Add Sandton to the branch_location enum
ALTER TYPE branch_location ADD VALUE IF NOT EXISTS 'Sandton';;