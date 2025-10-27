-- Migration: add_payfast_token_to_members
-- Created at: 1759922737

-- Add PayFast token field to members table
ALTER TABLE public.members 
ADD COLUMN IF NOT EXISTS payfast_token VARCHAR(255);

-- Add index for PayFast token lookups
CREATE INDEX IF NOT EXISTS idx_members_payfast_token ON public.members(payfast_token);;