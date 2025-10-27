-- Migration: enhance_invoices_for_pre_generation
-- Created at: 1759909354

-- Enhanced invoice system for pre-generation and subscription management
-- Add new columns to support invoice pre-generation and subscription billing

-- Add subscription and billing cycle tracking to invoices table
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS subscription_id uuid;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS billing_cycle_number integer DEFAULT 1;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS pre_generated boolean DEFAULT false;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS generated_at timestamp DEFAULT now();

-- Add package length field to membership_packages for 1-24 month packages
ALTER TABLE membership_packages ADD COLUMN IF NOT EXISTS package_length_months integer DEFAULT 1;

-- Add constraints for package length (1-24 months)
ALTER TABLE membership_packages ADD CONSTRAINT check_package_length_months 
  CHECK (package_length_months >= 1 AND package_length_months <= 24);

-- Create member_subscriptions table to track subscription lifecycle
CREATE TABLE IF NOT EXISTS member_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES members(id),
  package_id uuid NOT NULL REFERENCES membership_packages(id),
  subscription_start_date date NOT NULL,
  subscription_end_date date NOT NULL,
  billing_frequency text NOT NULL CHECK (billing_frequency IN ('monthly', '6_month_upfront', '12_month_upfront')),
  status text DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired', 'suspended')),
  total_billing_cycles integer NOT NULL,
  current_billing_cycle integer DEFAULT 1,
  next_billing_date date,
  auto_renewal boolean DEFAULT true,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_member_subscriptions_member_id ON member_subscriptions(member_id);
CREATE INDEX IF NOT EXISTS idx_member_subscriptions_status ON member_subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_member_subscriptions_next_billing ON member_subscriptions(next_billing_date);
CREATE INDEX IF NOT EXISTS idx_invoices_subscription_id ON invoices(subscription_id);
CREATE INDEX IF NOT EXISTS idx_invoices_pre_generated ON invoices(pre_generated);
CREATE INDEX IF NOT EXISTS idx_invoices_billing_cycle ON invoices(billing_cycle_number);

COMMENT ON TABLE member_subscriptions IS 'Tracks member subscription lifecycle and billing schedules';
COMMENT ON COLUMN invoices.subscription_id IS 'Links invoice to subscription for billing cycle tracking';
COMMENT ON COLUMN invoices.billing_cycle_number IS 'Which billing cycle this invoice represents (1, 2, 3, etc.)';
COMMENT ON COLUMN invoices.pre_generated IS 'True if invoice was generated in advance for future billing';
COMMENT ON COLUMN membership_packages.package_length_months IS 'Total duration of package in months (1-24)';;