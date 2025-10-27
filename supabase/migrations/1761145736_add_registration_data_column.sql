-- Migration: add_registration_data_column
-- Created at: 1761145736

-- Migration: Add registration_data column to payfast_transactions
-- Purpose: Store pending registration data for webhook to complete signup

ALTER TABLE public.payfast_transactions 
ADD COLUMN IF NOT EXISTS registration_data JSONB;

-- Update transaction_type enum to include 'registration'
ALTER TABLE public.payfast_transactions 
DROP CONSTRAINT IF EXISTS payfast_transactions_transaction_type_check;

ALTER TABLE public.payfast_transactions 
ADD CONSTRAINT payfast_transactions_transaction_type_check 
CHECK (transaction_type IN ('tokenization', 'adhoc_payment', 'webhook_notification', 'registration'));

-- Make member_id nullable for registration transactions (member doesn't exist yet)
ALTER TABLE public.payfast_transactions 
ALTER COLUMN member_id DROP NOT NULL;

-- Update payment_id column name for clarity (but handle if column doesn't exist)
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payfast_transactions' 
    AND column_name = 'payfast_payment_id'
  ) THEN
    ALTER TABLE public.payfast_transactions 
    RENAME COLUMN payfast_payment_id TO payment_id;
  END IF;
END $$;

COMMENT ON COLUMN public.payfast_transactions.registration_data IS 'Stores member registration data for webhook processing (PayFast card signups only)';;