-- Migration: dobilling_payment_methods
-- Created at: 1761292793

-- DoBilling Payment Methods Table
-- Stores bank account details for debit order processing

CREATE TABLE IF NOT EXISTS dobilling_payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  dobilling_payment_id VARCHAR(255) UNIQUE,
  bank_name VARCHAR(255) NOT NULL,
  account_number VARCHAR(255) NOT NULL,
  branch_code VARCHAR(6) NOT NULL,
  account_type VARCHAR(50) NOT NULL CHECK (account_type IN ('checking', 'savings', 'cheque')),
  account_holder_name VARCHAR(255) NOT NULL,
  status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended', 'deleted')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_dobilling_payment_methods_member_id ON dobilling_payment_methods(member_id);
CREATE INDEX IF NOT EXISTS idx_dobilling_payment_methods_status ON dobilling_payment_methods(status);
CREATE INDEX IF NOT EXISTS idx_dobilling_payment_methods_dobilling_id ON dobilling_payment_methods(dobilling_payment_id);

-- RLS Policies
ALTER TABLE dobilling_payment_methods ENABLE ROW LEVEL SECURITY;

-- Allow members to view their own payment methods
DROP POLICY IF EXISTS "Members can view own payment methods" ON dobilling_payment_methods;
CREATE POLICY "Members can view own payment methods"
  ON dobilling_payment_methods FOR SELECT
  USING (auth.uid()::text = member_id::text);

-- Allow staff to view all payment methods
DROP POLICY IF EXISTS "Staff can view all payment methods" ON dobilling_payment_methods;
CREATE POLICY "Staff can view all payment methods"
  ON dobilling_payment_methods FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM staff_users
      WHERE auth.uid()::text = id::text
    )
  );

-- Allow service role full access
DROP POLICY IF EXISTS "Service role full access on payment methods" ON dobilling_payment_methods;
CREATE POLICY "Service role full access on payment methods"
  ON dobilling_payment_methods FOR ALL
  USING (auth.jwt()->>'role' = 'service_role');

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_dobilling_payment_methods_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS dobilling_payment_methods_updated_at ON dobilling_payment_methods;
CREATE TRIGGER dobilling_payment_methods_updated_at
  BEFORE UPDATE ON dobilling_payment_methods
  FOR EACH ROW
  EXECUTE FUNCTION update_dobilling_payment_methods_updated_at();;