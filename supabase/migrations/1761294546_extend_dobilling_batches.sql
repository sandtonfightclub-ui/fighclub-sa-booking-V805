-- Migration: extend_dobilling_batches
-- Created at: 1761294546

-- Add missing columns to dobilling_batches table
ALTER TABLE dobilling_batches 
ADD COLUMN IF NOT EXISTS dobilling_gateway_token VARCHAR(255),
ADD COLUMN IF NOT EXISTS batch_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS submit_date DATE,
ADD COLUMN IF NOT EXISTS failure_reason TEXT,
ADD COLUMN IF NOT EXISTS failure_type VARCHAR(50),
ADD COLUMN IF NOT EXISTS webhook_events JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES staff_users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS submitted_by UUID REFERENCES staff_users(id) ON DELETE SET NULL;

-- Update existing records to use batch_name
UPDATE dobilling_batches 
SET batch_name = COALESCE(batch_name, 'Batch for ' || TO_CHAR(due_date, 'DD/MM/YYYY'))
WHERE batch_name IS NULL;

-- Update submit_date from actual_submission_date
UPDATE dobilling_batches 
SET submit_date = actual_submission_date::DATE
WHERE submit_date IS NULL AND actual_submission_date IS NOT NULL;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_dobilling_batches_submit_date ON dobilling_batches(submit_date) WHERE submit_date IS NOT NULL;

-- Function to create a new batch for a given due date
CREATE OR REPLACE FUNCTION create_dobilling_batch(
  p_due_date DATE,
  p_batch_name VARCHAR(255) DEFAULT NULL,
  p_created_by UUID DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  batch_uuid UUID;
  processing_date_calc DATE;
  batch_name_final VARCHAR(255);
BEGIN
  -- Calculate processing date (3 business days before due date)
  processing_date_calc := calculate_processing_date(p_due_date);
  
  -- Generate batch name if not provided
  IF p_batch_name IS NULL THEN
    batch_name_final := 'Batch for ' || TO_CHAR(p_due_date, 'DD/MM/YYYY');
  ELSE
    batch_name_final := p_batch_name;
  END IF;
  
  -- Create the batch record
  INSERT INTO dobilling_batches (
    batch_name,
    due_date,
    processing_date,
    created_by,
    status
  ) VALUES (
    batch_name_final,
    p_due_date,
    processing_date_calc,
    p_created_by,
    'pending'
  ) RETURNING id INTO batch_uuid;
  
  RETURN batch_uuid;
END;
$$ LANGUAGE plpgsql;

-- Function to get pending batches that need submission
CREATE OR REPLACE FUNCTION get_pending_batches_for_submission()
RETURNS TABLE (
  batch_id UUID,
  dobilling_batch_id VARCHAR(255),
  batch_name VARCHAR(255),
  due_date DATE,
  processing_date DATE,
  total_amount DECIMAL(10,2),
  total_transactions INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    b.id,
    b.dobilling_batch_id,
    b.batch_name,
    b.due_date,
    b.processing_date,
    b.total_amount,
    b.total_transactions
  FROM dobilling_batches b
  WHERE b.status = 'pending'
    AND b.processing_date <= CURRENT_DATE
    AND b.total_transactions > 0
  ORDER BY b.processing_date ASC, b.created_at ASC;
END;
$$ LANGUAGE plpgsql;;