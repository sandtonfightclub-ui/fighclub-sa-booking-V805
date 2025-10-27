-- Migration: add_package_overcharge_rate
-- Created at: 1760970038


-- Add overcharge_rate column to packages table
ALTER TABLE packages 
ADD COLUMN IF NOT EXISTS overcharge_rate DECIMAL(10,2) DEFAULT 100.00;

COMMENT ON COLUMN packages.overcharge_rate IS 'Price charged per session when member exceeds their allocation';
;