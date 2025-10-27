-- Migration: add_payment_method_to_members
-- Created at: 1760342668

-- Add payment_method column to members table
ALTER TABLE members ADD COLUMN IF NOT EXISTS payment_method TEXT 
  CHECK (payment_method IN ('payfast_card', 'debit_order', 'cash'));

-- Set default value for existing members (assume payfast_card for backward compatibility)
UPDATE members SET payment_method = 'payfast_card' WHERE payment_method IS NULL;

-- Add comment
COMMENT ON COLUMN members.payment_method IS 'Payment collection method: payfast_card (card payments), debit_order (DOB), cash';;