-- Migration: fix_members_rls_policies
-- Created at: 1760208736

-- Drop the old policies with wrong column name
DROP POLICY IF EXISTS members_select_own ON members;
DROP POLICY IF EXISTS members_update_own ON members;

-- Create new policies with correct column name (auth_user_id)
CREATE POLICY members_select_own ON members
  FOR SELECT
  TO authenticated
  USING (auth_user_id = auth.uid());

CREATE POLICY members_update_own ON members
  FOR UPDATE
  TO authenticated
  USING (auth_user_id = auth.uid());;