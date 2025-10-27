-- Migration: payment_failures
-- Created at: 1761292826

-- Payment Failures Tracking Table
-- Comprehensive tracking of payment failures across both PayFast and DoBilling

CREATE TABLE IF NOT EXISTS payment_failures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  
  -- Transaction references (can link to either PayFast or DoBilling)
  transaction_id UUID,
  dobilling_transaction_id UUID REFERENCES dobilling_transactions(id) ON DELETE SET NULL,
  invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
  
  -- Payment method type
  payment_method_type VARCHAR(50) NOT NULL CHECK (payment_method_type IN ('payfast', 'dobilling')),
  
  -- Failure information
  failure_type VARCHAR(50) NOT NULL CHECK (failure_type IN (
    'insufficient_funds',
    'stopped_payment',
    'reversed_payment',
    'account_closed',
    'invalid_account',
    'declined',
    'other'
  )),
  failure_count INTEGER DEFAULT 1,
  last_failure_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Actions taken
  booking_suspended BOOLEAN DEFAULT false,
  booking_suspended_date TIMESTAMP WITH TIME ZONE,
  
  -- Fee tracking
  penalty_fee_amount DECIMAL(10,2) DEFAULT 0,
  penalty_fee_charged BOOLEAN DEFAULT false,
  penalty_fee_charged_date TIMESTAMP WITH TIME ZONE,
  
  -- Communication tracking
  email_notifications_sent TEXT[],
  last_notification_date TIMESTAMP WITH TIME ZONE,
  
  -- Resolution tracking
  resolved BOOLEAN DEFAULT false,
  resolved_date TIMESTAMP WITH TIME ZONE,
  resolved_by UUID REFERENCES staff_users(id) ON DELETE SET NULL,
  resolution_notes TEXT,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_payment_failures_member_id ON payment_failures(member_id);
CREATE INDEX IF NOT EXISTS idx_payment_failures_resolved ON payment_failures(resolved) WHERE NOT resolved;
CREATE INDEX IF NOT EXISTS idx_payment_failures_booking_suspended ON payment_failures(booking_suspended) WHERE booking_suspended;
CREATE INDEX IF NOT EXISTS idx_payment_failures_failure_type ON payment_failures(failure_type);
CREATE INDEX IF NOT EXISTS idx_payment_failures_payment_method ON payment_failures(payment_method_type);
CREATE INDEX IF NOT EXISTS idx_payment_failures_last_failure ON payment_failures(last_failure_date);

-- RLS Policies
ALTER TABLE payment_failures ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view own failures" ON payment_failures;
CREATE POLICY "Members can view own failures"
  ON payment_failures FOR SELECT
  USING (auth.uid()::text = member_id::text);

DROP POLICY IF EXISTS "Staff can view all failures" ON payment_failures;
CREATE POLICY "Staff can view all failures"
  ON payment_failures FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM staff_users
      WHERE auth.uid()::text = id::text
    )
  );

DROP POLICY IF EXISTS "Service role full access on failures" ON payment_failures;
CREATE POLICY "Service role full access on failures"
  ON payment_failures FOR ALL
  USING (auth.jwt()->>'role' = 'service_role');

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_payment_failures_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS payment_failures_updated_at ON payment_failures;
CREATE TRIGGER payment_failures_updated_at
  BEFORE UPDATE ON payment_failures
  FOR EACH ROW
  EXECUTE FUNCTION update_payment_failures_updated_at();

-- Function to automatically suspend bookings on payment failure
CREATE OR REPLACE FUNCTION suspend_booking_on_payment_failure()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.booking_suspended = true AND OLD.booking_suspended = false THEN
    -- Update member's booking_allowed status
    UPDATE members
    SET booking_allowed = false
    WHERE id = NEW.member_id;
    
    NEW.booking_suspended_date = NOW();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS payment_failure_suspend_booking ON payment_failures;
CREATE TRIGGER payment_failure_suspend_booking
  BEFORE UPDATE ON payment_failures
  FOR EACH ROW
  EXECUTE FUNCTION suspend_booking_on_payment_failure();;