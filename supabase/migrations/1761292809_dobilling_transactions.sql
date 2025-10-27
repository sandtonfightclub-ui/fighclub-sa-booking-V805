-- Migration: dobilling_transactions
-- Created at: 1761292809

-- DoBilling Transactions Table
-- Tracks all debit order transactions and their statuses

CREATE TABLE IF NOT EXISTS dobilling_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
  dobilling_payment_method_id UUID REFERENCES dobilling_payment_methods(id) ON DELETE SET NULL,
  
  -- DoBilling IDs
  dobilling_batch_id VARCHAR(255),
  dobilling_transaction_id VARCHAR(255),
  dobilling_line_id VARCHAR(255),
  
  -- Amounts
  amount DECIMAL(10,2) NOT NULL,
  fee_amount DECIMAL(10,2) DEFAULT 0,
  total_amount DECIMAL(10,2) GENERATED ALWAYS AS (amount + fee_amount) STORED,
  
  -- Status tracking
  status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending',
    'processing',
    'submitted',
    'success',
    'failed_insufficient_funds',
    'failed_stopped_payment',
    'failed_reversed_payment',
    'failed_other'
  )),
  
  -- Failure tracking
  failure_reason TEXT,
  failure_type VARCHAR(50) CHECK (failure_type IN (
    'insufficient_funds',
    'stopped_payment',
    'reversed_payment',
    'account_closed',
    'invalid_account',
    'other'
  )),
  
  -- Retry logic
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  next_retry_date DATE,
  
  -- Dates
  batch_date DATE,
  process_date DATE,
  transaction_date TIMESTAMP WITH TIME ZONE,
  
  -- Webhook data
  webhook_data JSONB,
  
  -- Metadata
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_dobilling_transactions_member_id ON dobilling_transactions(member_id);
CREATE INDEX IF NOT EXISTS idx_dobilling_transactions_invoice_id ON dobilling_transactions(invoice_id);
CREATE INDEX IF NOT EXISTS idx_dobilling_transactions_status ON dobilling_transactions(status);
CREATE INDEX IF NOT EXISTS idx_dobilling_transactions_batch_id ON dobilling_transactions(dobilling_batch_id);
CREATE INDEX IF NOT EXISTS idx_dobilling_transactions_batch_date ON dobilling_transactions(batch_date);
CREATE INDEX IF NOT EXISTS idx_dobilling_transactions_process_date ON dobilling_transactions(process_date);
CREATE INDEX IF NOT EXISTS idx_dobilling_transactions_next_retry ON dobilling_transactions(next_retry_date) WHERE status LIKE 'failed_%';

-- RLS Policies
ALTER TABLE dobilling_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view own transactions" ON dobilling_transactions;
CREATE POLICY "Members can view own transactions"
  ON dobilling_transactions FOR SELECT
  USING (auth.uid()::text = member_id::text);

DROP POLICY IF EXISTS "Staff can view all transactions" ON dobilling_transactions;
CREATE POLICY "Staff can view all transactions"
  ON dobilling_transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM staff_users
      WHERE auth.uid()::text = id::text
    )
  );

DROP POLICY IF EXISTS "Service role full access on transactions" ON dobilling_transactions;
CREATE POLICY "Service role full access on transactions"
  ON dobilling_transactions FOR ALL
  USING (auth.jwt()->>'role' = 'service_role');

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_dobilling_transactions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS dobilling_transactions_updated_at ON dobilling_transactions;
CREATE TRIGGER dobilling_transactions_updated_at
  BEFORE UPDATE ON dobilling_transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_dobilling_transactions_updated_at();;