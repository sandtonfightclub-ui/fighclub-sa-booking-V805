-- Migration: enable_rls_core_member_tables
-- Created at: 1760046450

-- Enable RLS on core member and financial tables
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_statements ENABLE ROW LEVEL SECURITY;

-- Members table policies
-- Members can read and update their own profile
CREATE POLICY "members_select_own"
ON members
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "members_update_own"
ON members
FOR UPDATE
TO authenticated
USING (user_id = auth.uid());

-- Admins can access all member records
CREATE POLICY "members_admin_access"
ON members
FOR ALL
TO authenticated
USING (is_admin());

-- Service role can access all (for edge functions)
CREATE POLICY "members_service_role_access"
ON members
FOR ALL
TO service_role
USING (true);

-- Payments table policies
-- Members can only see their own payments
CREATE POLICY "payments_select_own"
ON payments
FOR SELECT
TO authenticated
USING (
  member_id IN (
    SELECT id FROM members WHERE user_id = auth.uid()
  )
);

-- Admins can see all payments
CREATE POLICY "payments_admin_access"
ON payments
FOR ALL
TO authenticated
USING (is_admin());

-- Service role can access all
CREATE POLICY "payments_service_role_access"
ON payments
FOR ALL
TO service_role
USING (true);

-- Invoices table policies
-- Members can only see their own invoices
CREATE POLICY "invoices_select_own"
ON invoices
FOR SELECT
TO authenticated
USING (
  member_id IN (
    SELECT id FROM members WHERE user_id = auth.uid()
  )
);

-- Admins can see all invoices
CREATE POLICY "invoices_admin_access"
ON invoices
FOR ALL
TO authenticated
USING (is_admin());

-- Service role can access all
CREATE POLICY "invoices_service_role_access"
ON invoices
FOR ALL
TO service_role
USING (true);

-- Financial transactions (admin only)
CREATE POLICY "financial_transactions_admin_only"
ON financial_transactions
FOR ALL
TO authenticated
USING (is_admin());

CREATE POLICY "financial_transactions_service_role_access"
ON financial_transactions
FOR ALL
TO service_role
USING (true);

-- Member statements (members can see their own)
CREATE POLICY "member_statements_select_own"
ON member_statements
FOR SELECT
TO authenticated
USING (
  member_id IN (
    SELECT id FROM members WHERE user_id = auth.uid()
  )
);

CREATE POLICY "member_statements_admin_access"
ON member_statements
FOR ALL
TO authenticated
USING (is_admin());

CREATE POLICY "member_statements_service_role_access"
ON member_statements
FOR ALL
TO service_role
USING (true);;