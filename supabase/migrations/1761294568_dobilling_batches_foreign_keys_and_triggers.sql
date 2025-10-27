-- Migration: dobilling_batches_foreign_keys_and_triggers
-- Created at: 1761294568

-- Add foreign key constraint for batch_id
ALTER TABLE dobilling_transactions 
ADD CONSTRAINT fk_dobilling_transactions_batch_id 
FOREIGN KEY (batch_id) REFERENCES dobilling_batches(id) ON DELETE SET NULL;

-- Create trigger function to update batch totals when transactions are added/updated
CREATE OR REPLACE FUNCTION update_batch_totals()
RETURNS TRIGGER AS $$
DECLARE
  batch_uuid UUID;
  new_total DECIMAL(10,2);
  new_count INTEGER;
BEGIN
  -- Determine which batch to update based on the operation
  IF TG_OP = 'INSERT' THEN
    batch_uuid := NEW.batch_id;
  ELSIF TG_OP = 'UPDATE' THEN
    batch_uuid := NEW.batch_id;
    -- If batch_id changed, update both old and new batches
    IF OLD.batch_id != NEW.batch_id THEN
      -- Update old batch
      IF OLD.batch_id IS NOT NULL THEN
        UPDATE dobilling_batches SET
          total_amount = total_amount - COALESCE(OLD.amount, 0) - COALESCE(OLD.fee_amount, 0),
          total_transactions = total_transactions - 1
        WHERE id = OLD.batch_id;
      END IF;
      
      batch_uuid := NEW.batch_id;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    batch_uuid := OLD.batch_id;
    IF batch_uuid IS NOT NULL THEN
      UPDATE dobilling_batches SET
        total_amount = total_amount - COALESCE(OLD.amount, 0) - COALESCE(OLD.fee_amount, 0),
        total_transactions = total_transactions - 1
      WHERE id = batch_uuid;
    END IF;
    RETURN OLD;
  END IF;
  
  -- Update the batch totals if batch_uuid is not null
  IF batch_uuid IS NOT NULL THEN
    SELECT 
      COALESCE(SUM(amount + COALESCE(fee_amount, 0)), 0),
      COUNT(*)
    INTO new_total, new_count
    FROM dobilling_transactions 
    WHERE batch_id = batch_uuid;
    
    UPDATE dobilling_batches SET
      total_amount = new_total,
      total_transactions = new_count,
      updated_at = NOW()
    WHERE id = batch_uuid;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update batch totals when transactions change
DROP TRIGGER IF EXISTS update_batch_totals_trigger ON dobilling_transactions;
CREATE TRIGGER update_batch_totals_trigger
  AFTER INSERT OR UPDATE OR DELETE ON dobilling_transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_batch_totals();

-- RLS Policies for dobilling_batches
-- Allow service role full access
DROP POLICY IF EXISTS "Service role full access on batches" ON dobilling_batches;
CREATE POLICY "Service role full access on batches"
  ON dobilling_batches FOR ALL
  USING (auth.jwt()->>'role' = 'service_role');

-- Allow all authenticated users to read batches (needed for transaction tracking)
DROP POLICY IF EXISTS "All authenticated can read batches" ON dobilling_batches;
CREATE POLICY "All authenticated can read batches"
  ON dobilling_batches FOR SELECT
  TO authenticated
  USING (true);

-- Staff can create and update batches
DROP POLICY IF EXISTS "Staff can create batches" ON dobilling_batches;
DROP POLICY IF EXISTS "Staff can update batches" ON dobilling_batches;
CREATE POLICY "Staff can create batches"
  ON dobilling_batches FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM staff_users
      WHERE auth.uid()::text = id::text
    )
  );

CREATE POLICY "Staff can update batches"
  ON dobilling_batches FOR UPDATE
  USING (
    created_by = auth.uid()::text OR
    EXISTS (
      SELECT 1 FROM staff_users
      WHERE auth.uid()::text = id::text AND role = 'admin'
    )
  );;