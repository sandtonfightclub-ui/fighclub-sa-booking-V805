-- Migration: add_preferred_debit_day
-- Created at: 1761296432

-- DoBilling Payment Methods Table Enhancement
-- Add preferred_debit_day column to support two specific debit days (1st and 25th)

-- Add preferred_debit_day column to dobilling_payment_methods
ALTER TABLE dobilling_payment_methods 
ADD COLUMN IF NOT EXISTS preferred_debit_day INTEGER 
CHECK (preferred_debit_day IN (1, 25));

-- Add comment for documentation
COMMENT ON COLUMN dobilling_payment_methods.preferred_debit_day IS 'Preferred debit day: 1 = 1st of month, 25 = 25th of month';

-- Create index for performance on the new column
CREATE INDEX IF NOT EXISTS idx_dobilling_payment_methods_preferred_debit_day 
ON dobilling_payment_methods(preferred_debit_day);

-- Update existing records to have a default value if any exist
UPDATE dobilling_payment_methods 
SET preferred_debit_day = 25 
WHERE preferred_debit_day IS NULL;;