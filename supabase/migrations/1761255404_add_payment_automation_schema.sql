-- Migration: add_payment_automation_schema
-- Created at: 1761255404


-- Phase 1: Database Schema Enhancement for Automated Payment Processing

-- 1. Add booking_allowed column to members table
ALTER TABLE members ADD COLUMN IF NOT EXISTS booking_allowed BOOLEAN DEFAULT true;

-- Add comment to explain the field
COMMENT ON COLUMN members.booking_allowed IS 'Controls whether member can create bookings. Set to false when payment fails, restored to true on successful payment.';

-- 2. Create payment_attempts table for retry tracking
CREATE TABLE IF NOT EXISTS payment_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL,
    invoice_id UUID NOT NULL,
    attempt_number INTEGER NOT NULL,
    attempt_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status TEXT NOT NULL CHECK (status IN ('success', 'failed')),
    payfast_response JSONB,
    error_message TEXT,
    amount NUMERIC(10,2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add comment to explain the table
COMMENT ON TABLE payment_attempts IS 'Tracks all payment attempts including retries. Used for monitoring and retry logic.';

-- 3. Add invoice_number and billing_period fields if they do not exist
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS invoice_number TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS billing_period_start DATE;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS billing_period_end DATE;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS package_id UUID;

-- 4. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_invoices_due_date_status ON invoices(due_date, status) WHERE status IN ('pending', 'failed');
CREATE INDEX IF NOT EXISTS idx_invoices_member_status ON invoices(member_id, status);
CREATE INDEX IF NOT EXISTS idx_invoices_billing_period ON invoices(billing_period_start, billing_period_end);
CREATE INDEX IF NOT EXISTS idx_payment_attempts_invoice ON payment_attempts(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payment_attempts_member ON payment_attempts(member_id);
CREATE INDEX IF NOT EXISTS idx_members_booking_allowed ON members(booking_allowed) WHERE booking_allowed = false;

-- 5. Add current month index for efficient filtering
CREATE INDEX IF NOT EXISTS idx_invoices_current_month ON invoices(billing_period_start) 
WHERE status IN ('pending', 'failed') 
AND billing_period_start >= date_trunc('month', CURRENT_DATE);

COMMENT ON INDEX idx_invoices_current_month IS 'Optimizes queries for current month invoice processing';
;