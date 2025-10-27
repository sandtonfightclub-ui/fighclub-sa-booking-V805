-- Migration: enhanced_members_schema
-- Created at: 1760038346

-- Add member_id column and other enhancements to members table
ALTER TABLE members 
ADD COLUMN IF NOT EXISTS member_id TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS first_billing_date DATE,
ADD COLUMN IF NOT EXISTS contract_start_date DATE,
ADD COLUMN IF NOT EXISTS contract_end_date DATE;

-- Update freeze_days_remaining default for World Champ upgrade
ALTER TABLE members 
ALTER COLUMN freeze_days_remaining SET DEFAULT 60;;