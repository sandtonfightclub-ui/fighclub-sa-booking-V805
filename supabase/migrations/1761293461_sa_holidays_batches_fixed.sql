-- Migration: sa_holidays_batches_fixed
-- Created at: 1761293461

-- South African Public Holidays Table
CREATE TABLE IF NOT EXISTS sa_public_holidays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sa_holidays_date ON sa_public_holidays(date);

-- Insert 2025 SA Public Holidays
INSERT INTO sa_public_holidays (date, name) VALUES
('2025-01-01', 'New Years Day'),
('2025-03-21', 'Human Rights Day'),
('2025-04-18', 'Good Friday'),
('2025-04-21', 'Family Day'),
('2025-04-27', 'Freedom Day'),
('2025-05-01', 'Workers Day'),
('2025-06-16', 'Youth Day'),
('2025-08-09', 'Womens Day'),
('2025-09-24', 'Heritage Day'),
('2025-12-16', 'Day of Reconciliation'),
('2025-12-25', 'Christmas Day'),
('2025-12-26', 'Day of Goodwill')
ON CONFLICT (date) DO NOTHING;

-- DoBilling Batches Table
CREATE TABLE IF NOT EXISTS dobilling_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dobilling_batch_id VARCHAR(255) UNIQUE,
  batch_token VARCHAR(255),
  due_date DATE NOT NULL,
  processing_date DATE NOT NULL,
  actual_submission_date TIMESTAMP WITH TIME ZONE,
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'submitted', 'processing', 'completed', 'failed')),
  total_amount DECIMAL(10,2) DEFAULT 0,
  total_transactions INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dobilling_batches_due_date ON dobilling_batches(due_date);
CREATE INDEX IF NOT EXISTS idx_dobilling_batches_status ON dobilling_batches(status);
CREATE INDEX IF NOT EXISTS idx_dobilling_batches_dobilling_id ON dobilling_batches(dobilling_batch_id);

-- Add batch_id FK to transactions
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'dobilling_transactions' 
    AND column_name = 'batch_id'
  ) THEN
    ALTER TABLE dobilling_transactions ADD COLUMN batch_id UUID REFERENCES dobilling_batches(id) ON DELETE SET NULL;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE indexname = 'idx_dobilling_transactions_batch_id'
  ) THEN
    CREATE INDEX idx_dobilling_transactions_batch_id ON dobilling_transactions(batch_id);
  END IF;
END $$;

-- Trigger for dobilling_batches
CREATE OR REPLACE FUNCTION update_dobilling_batches_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS dobilling_batches_updated_at ON dobilling_batches;
CREATE TRIGGER dobilling_batches_updated_at
  BEFORE UPDATE ON dobilling_batches
  FOR EACH ROW
  EXECUTE FUNCTION update_dobilling_batches_updated_at();

-- RLS for dobilling_batches
ALTER TABLE dobilling_batches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff can view all batches" ON dobilling_batches;
CREATE POLICY "Staff can view all batches"
  ON dobilling_batches FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM staff_users
      WHERE auth.uid()::text = id::text
    )
  );

DROP POLICY IF EXISTS "Service role full access on batches" ON dobilling_batches;
CREATE POLICY "Service role full access on batches"
  ON dobilling_batches FOR ALL
  USING (auth.jwt()->>'role' = 'service_role');;