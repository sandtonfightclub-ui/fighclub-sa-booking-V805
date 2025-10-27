-- Migration: update_package_billing_frequencies
-- Created at: 1759908807

-- Drop the complex billing tables since we're using a simpler model
DROP TABLE IF EXISTS billing_cycles CASCADE;
DROP TABLE IF EXISTS package_terms CASCADE;
DROP TABLE IF EXISTS billing_history CASCADE;

-- Add billing frequency to membership_packages table
ALTER TABLE membership_packages 
ADD COLUMN IF NOT EXISTS billing_frequency VARCHAR(20) DEFAULT 'monthly' CHECK (billing_frequency IN ('monthly', '6_month_upfront', '12_month_upfront'));

-- Update existing packages to have monthly billing by default
UPDATE membership_packages 
SET billing_frequency = 'monthly' 
WHERE billing_frequency IS NULL;;