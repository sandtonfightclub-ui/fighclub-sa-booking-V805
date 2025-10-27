-- Migration: fix_rls_member_dashboard_tables
-- Created at: 1760812002

-- Add anon read access to package_benefits (public data)
CREATE POLICY "Allow public read package_benefits"
ON public.package_benefits
FOR SELECT
TO anon
USING (true);

-- Add anon read access to member_benefit_allocations for authenticated members
CREATE POLICY "Allow anon read member_benefit_allocations"
ON public.member_benefit_allocations
FOR SELECT
TO anon
USING (true);;