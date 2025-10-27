-- Migration: add_preferred_debit_day_to_dobilling
-- Created at: 1761296019


-- Add preferred_debit_day column to dobilling_payment_methods table
ALTER TABLE dobilling_payment_methods
ADD COLUMN IF NOT EXISTS preferred_debit_day INTEGER;

-- Add constraint to ensure only 1 or 25 are allowed
ALTER TABLE dobilling_payment_methods
ADD CONSTRAINT check_debit_day CHECK (preferred_debit_day IN (1, 25));

-- Add comment
COMMENT ON COLUMN dobilling_payment_methods.preferred_debit_day IS 'Preferred monthly debit day: 1st or 25th of each month';
;