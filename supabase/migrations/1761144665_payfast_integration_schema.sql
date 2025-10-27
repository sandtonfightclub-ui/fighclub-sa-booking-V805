-- Migration: payfast_integration_schema
-- Created at: 1761144665

-- PayFast Integration Schema Migration
-- Adds payment_method and payfast_subscription_id to members table
-- Adds payment tracking fields to invoices table
-- Creates payfast_transactions audit table

-- Add payment method and PayFast subscription ID to members table
ALTER TABLE public.members
ADD COLUMN IF NOT EXISTS payment_method TEXT CHECK (payment_method IN ('card', 'debit_order')),
ADD COLUMN IF NOT EXISTS payfast_subscription_id TEXT;

-- Add PayFast tracking fields to invoices table
ALTER TABLE public.invoices
ADD COLUMN IF NOT EXISTS payfast_payment_id TEXT,
ADD COLUMN IF NOT EXISTS payment_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS auto_charge_eligible BOOLEAN DEFAULT false;

-- Create PayFast transactions audit table
CREATE TABLE IF NOT EXISTS public.payfast_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id UUID REFERENCES public.members(id) ON DELETE CASCADE,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('tokenization', 'adhoc_payment', 'manual_payment')),
  amount DECIMAL(10,2) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'pending')),
  payfast_payment_id TEXT,
  payfast_subscription_id TEXT,
  payfast_response JSONB,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_payfast_transactions_member_id ON public.payfast_transactions(member_id);
CREATE INDEX IF NOT EXISTS idx_payfast_transactions_invoice_id ON public.payfast_transactions(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payfast_transactions_created_at ON public.payfast_transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_members_payfast_subscription_id ON public.members(payfast_subscription_id);
CREATE INDEX IF NOT EXISTS idx_invoices_auto_charge ON public.invoices(auto_charge_eligible) WHERE auto_charge_eligible = true;

-- Add comment to explain the schema
COMMENT ON COLUMN public.members.payment_method IS 'Payment method selected by member: card (PayFast) or debit_order';
COMMENT ON COLUMN public.members.payfast_subscription_id IS 'PayFast token for recurring card charges';
COMMENT ON TABLE public.payfast_transactions IS 'Audit log for all PayFast payment transactions';;