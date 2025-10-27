-- Migration: update_invoices_payment_method_values
-- Created at: 1760342670

-- Drop existing constraint on payment_method in invoices table if it exists
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'invoices_payment_method_check' 
    AND table_name = 'invoices'
  ) THEN
    ALTER TABLE invoices DROP CONSTRAINT invoices_payment_method_check;
  END IF;
END $$;

-- Add payment_method column if it doesn't exist
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS payment_method TEXT;

-- Add new constraint with updated values
ALTER TABLE invoices ADD CONSTRAINT invoices_payment_method_check 
  CHECK (payment_method IN ('payfast_card', 'debit_order', 'cash', 'payfast'));

-- Update existing invoices that have 'card' or null to 'payfast_card'
UPDATE invoices SET payment_method = 'payfast_card' 
  WHERE payment_method IS NULL OR payment_method = 'card' OR payment_method = 'payfast';

-- Add comment
COMMENT ON COLUMN invoices.payment_method IS 'Payment method used: payfast_card (card), debit_order (DOB), cash';;