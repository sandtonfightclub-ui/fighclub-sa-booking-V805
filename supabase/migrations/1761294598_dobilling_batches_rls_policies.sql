-- Migration: dobilling_batches_rls_policies
-- Created at: 1761294598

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

-- Staff can create batches
DROP POLICY IF EXISTS "Staff can create batches" ON dobilling_batches;
CREATE POLICY "Staff can create batches"
  ON dobilling_batches FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM staff_users
      WHERE staff_users.id = auth.uid()
    )
  );

-- Staff can update batches they created or all if admin
DROP POLICY IF EXISTS "Staff can update batches" ON dobilling_batches;
CREATE POLICY "Staff can update batches"
  ON dobilling_batches FOR UPDATE
  USING (
    created_by = auth.uid() OR
    EXISTS (
      SELECT 1 FROM staff_users
      WHERE staff_users.id = auth.uid() AND role = 'admin'
    )
  );;