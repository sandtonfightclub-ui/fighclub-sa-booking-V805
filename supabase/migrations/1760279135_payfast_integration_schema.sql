-- Migration: PayFast Integration Schema
-- Created at: 1760279135

-- Add payment_method enum to members table
ALTER TABLE public.members 
ADD COLUMN IF NOT EXISTS payment_method TEXT CHECK (payment_method IN ('card', 'debit_order')) DEFAULT 'card';

-- Rename payfast_token to payfast_subscription_id for clarity
ALTER TABLE public.members 
RENAME COLUMN payfast_token TO payfast_subscription_id;

-- Add index for payment method lookups
CREATE INDEX IF NOT EXISTS idx_members_payment_method ON public.members(payment_method);

-- Create PayFast transactions table for logging and audit
CREATE TABLE IF NOT EXISTS public.payfast_transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  member_id UUID REFERENCES public.members(id) ON DELETE CASCADE,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
  transaction_type TEXT CHECK (transaction_type IN ('tokenization', 'adhoc_payment', 'webhook_notification')) NOT NULL,
  amount DECIMAL(10,2),
  status TEXT CHECK (status IN ('pending', 'success', 'failed', 'cancelled')) DEFAULT 'pending',
  payfast_payment_id TEXT,
  payfast_subscription_id TEXT,
  payfast_response JSONB,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indices for common queries
CREATE INDEX IF NOT EXISTS idx_payfast_transactions_member_id ON public.payfast_transactions(member_id);
CREATE INDEX IF NOT EXISTS idx_payfast_transactions_invoice_id ON public.payfast_transactions(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payfast_transactions_status ON public.payfast_transactions(status);
CREATE INDEX IF NOT EXISTS idx_payfast_transactions_payment_id ON public.payfast_transactions(payfast_payment_id);

-- Add auto_charge flag to invoices for automated processing
ALTER TABLE public.invoices 
ADD COLUMN IF NOT EXISTS auto_charge BOOLEAN DEFAULT TRUE;

-- Create index for auto-charge queries
CREATE INDEX IF NOT EXISTS idx_invoices_auto_charge ON public.invoices(auto_charge);

COMMENT ON TABLE public.payfast_transactions IS 'Logs all PayFast transactions for audit trail and troubleshooting';
COMMENT ON COLUMN public.members.payment_method IS 'Payment method selected during signup: card (PayFast) or debit_order (DOB)';
COMMENT ON COLUMN public.members.payfast_subscription_id IS 'PayFast subscription token for adhoc payments';
COMMENT ON COLUMN public.invoices.auto_charge IS 'Whether this invoice should be automatically charged on due date';
