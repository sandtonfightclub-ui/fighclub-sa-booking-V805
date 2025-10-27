-- Migration: dobilling_batches
-- Created at: 1761294522

-- DoBilling Batches Table
-- Tracks batch submissions for debit order processing

CREATE TABLE IF NOT EXISTS dobilling_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- DoBilling identifiers
  dobilling_batch_id VARCHAR(255) UNIQUE,
  dobilling_gateway_token VARCHAR(255),
  
  -- Batch details
  batch_name VARCHAR(255) NOT NULL,
  total_amount DECIMAL(10,2) DEFAULT 0,
  total_transactions INTEGER DEFAULT 0,
  
  -- Dates
  due_date DATE NOT NULL, -- When payment should be processed
  processing_date DATE NOT NULL, -- Calculated date for submission (3 days before due date)
  submit_date DATE, -- When actually submitted to DoBilling
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Status tracking
  status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending', -- Created but not yet submitted
    'submitted', -- Submitted to DoBilling
    'processing', -- DoBilling is processing
    'completed', -- All transactions processed
    'failed', -- Batch failed
    'cancelled' -- Manually cancelled
  )),
  
  -- Failure information
  failure_reason TEXT,
  failure_type VARCHAR(50),
  
  -- Webhook tracking
  webhook_events JSONB DEFAULT '[]'::jsonb, -- Array of webhook events received
  
  -- Notes
  notes TEXT,
  
  -- Staff tracking
  created_by UUID REFERENCES staff_users(id) ON DELETE SET NULL,
  submitted_by UUID REFERENCES staff_users(id) ON DELETE SET NULL
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_dobilling_batches_dobilling_id ON dobilling_batches(dobilling_batch_id);
CREATE INDEX IF NOT EXISTS idx_dobilling_batches_due_date ON dobilling_batches(due_date);
CREATE INDEX IF NOT EXISTS idx_dobilling_batches_processing_date ON dobilling_batches(processing_date);
CREATE INDEX IF NOT EXISTS idx_dobilling_batches_status ON dobilling_batches(status);
CREATE INDEX IF NOT EXISTS idx_dobilling_batches_submit_date ON dobilling_batches(submit_date) WHERE submit_date IS NOT NULL;

-- RLS Policies
ALTER TABLE dobilling_batches ENABLE ROW LEVEL SECURITY;

-- Staff can view all batches
CREATE POLICY "Staff can view all batches"
  ON dobilling_batches FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM staff_users
      WHERE auth.uid()::text = id::text
    )
  );

-- Staff can create batches
CREATE POLICY "Staff can create batches"
  ON dobilling_batches FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM staff_users
      WHERE auth.uid()::text = id::text
    )
  );

-- Staff can update batches they created or all if admin
CREATE POLICY "Staff can update batches"
  ON dobilling_batches FOR UPDATE
  USING (
    created_by = auth.uid()::text OR
    EXISTS (
      SELECT 1 FROM staff_users
      WHERE auth.uid()::text = id::text AND role = 'admin'
    )
  );

-- Service role full access
CREATE POLICY "Service role full access on batches"
  ON dobilling_batches FOR ALL
  USING (auth.jwt()->>'role' = 'service_role');

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_dobilling_batches_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER dobilling_batches_updated_at
  BEFORE UPDATE ON dobilling_batches
  FOR EACH ROW
  EXECUTE FUNCTION update_dobilling_batches_updated_at();;