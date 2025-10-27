-- Migration: update_existing_packages_billing_frequency
-- Created at: 1759908919

-- Update existing packages to have proper billing frequencies
UPDATE membership_packages 
SET billing_frequency = 'monthly' 
WHERE billing_frequency IS NULL;

-- Set some packages to different frequencies for demonstration
UPDATE membership_packages 
SET billing_frequency = '6_month_upfront' 
WHERE name LIKE '%Annual%' AND duration_months = 6;

UPDATE membership_packages 
SET billing_frequency = '12_month_upfront' 
WHERE name LIKE '%Annual%' AND duration_months = 12;;