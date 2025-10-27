-- Migration: enhanced_member_management_system
-- Created at: 1759911263

-- Enhanced Member Management System Schema
-- Add comprehensive member profile and lifecycle management capabilities

-- Add branch locations enum
CREATE TYPE branch_location AS ENUM (
  'Bassonia', 'Bellairs', 'Boskruin', 'Boxburg', 'Bryanston', 
  'Centurion', 'Clearwater', 'Dainfern', 'Kyalami', 'Menlyn', 
  'Midrand', 'Morningside', 'Umhlanga', 'Victory Park'
);

-- Add ID/Passport type enum
CREATE TYPE id_passport_type AS ENUM ('id', 'passport');

-- Add membership status enum
CREATE TYPE membership_status AS ENUM ('active', 'frozen', 'cancelled', 'pending');

-- Enhance members table with new fields
ALTER TABLE members ADD COLUMN IF NOT EXISTS branch branch_location;
ALTER TABLE members ADD COLUMN IF NOT EXISTS member_id VARCHAR(50);
ALTER TABLE members ADD COLUMN IF NOT EXISTS id_passport_type id_passport_type DEFAULT 'id';
ALTER TABLE members ADD COLUMN IF NOT EXISTS id_passport_number VARCHAR(50);
ALTER TABLE members ADD COLUMN IF NOT EXISTS date_of_birth DATE;
ALTER TABLE members ADD COLUMN IF NOT EXISTS first_billing_date DATE;
ALTER TABLE members ADD COLUMN IF NOT EXISTS membership_status membership_status DEFAULT 'active';
ALTER TABLE members ADD COLUMN IF NOT EXISTS freeze_start_date DATE;
ALTER TABLE members ADD COLUMN IF NOT EXISTS freeze_end_date DATE;
ALTER TABLE members ADD COLUMN IF NOT EXISTS cancellation_date DATE;
ALTER TABLE members ADD COLUMN IF NOT EXISTS last_billing_date DATE;

-- Update existing status column to use new enum
ALTER TABLE members ALTER COLUMN status TYPE VARCHAR(20);
UPDATE members SET status = 'active' WHERE status NOT IN ('active', 'inactive', 'suspended', 'pending');

-- Create package change history table
CREATE TABLE IF NOT EXISTS package_change_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id),
  old_package_id UUID REFERENCES membership_packages(id),
  new_package_id UUID REFERENCES membership_packages(id),
  change_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reason TEXT,
  changed_by VARCHAR(255),
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create communication logs table
CREATE TABLE IF NOT EXISTS communication_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id),
  communication_type VARCHAR(50) NOT NULL,
  subject VARCHAR(255),
  content TEXT,
  source VARCHAR(100),
  direction VARCHAR(20) DEFAULT 'outbound', -- 'inbound', 'outbound'
  timestamp TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create member statements table for PDF generation tracking
CREATE TABLE IF NOT EXISTS member_statements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id),
  statement_number VARCHAR(100) NOT NULL UNIQUE,
  statement_date DATE NOT NULL DEFAULT CURRENT_DATE,
  from_date DATE NOT NULL,
  to_date DATE NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  paid_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  balance_due DECIMAL(10,2) NOT NULL DEFAULT 0,
  statement_status VARCHAR(20) DEFAULT 'generated',
  pdf_url TEXT,
  generated_at TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create WordPress integration tracking table
CREATE TABLE IF NOT EXISTS wordpress_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id),
  wordpress_user_id INTEGER,
  wordpress_username VARCHAR(100),
  wordpress_email VARCHAR(255),
  integration_status VARCHAR(50) DEFAULT 'pending',
  last_sync_date TIMESTAMP,
  sync_errors TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create ad hoc invoices table for scheduled/manual invoices
CREATE TABLE IF NOT EXISTS ad_hoc_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id),
  invoice_id UUID REFERENCES invoices(id),
  description TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  scheduled_date DATE,
  processing_status VARCHAR(50) DEFAULT 'pending',
  created_by VARCHAR(255),
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  processed_at TIMESTAMP
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_members_branch ON members(branch);
CREATE INDEX IF NOT EXISTS idx_members_member_id ON members(member_id);
CREATE INDEX IF NOT EXISTS idx_members_membership_status ON members(membership_status);
CREATE INDEX IF NOT EXISTS idx_members_first_billing_date ON members(first_billing_date);
CREATE INDEX IF NOT EXISTS idx_members_cancellation_date ON members(cancellation_date);
CREATE INDEX IF NOT EXISTS idx_package_change_history_member_id ON package_change_history(member_id);
CREATE INDEX IF NOT EXISTS idx_communication_logs_member_id ON communication_logs(member_id);
CREATE INDEX IF NOT EXISTS idx_communication_logs_timestamp ON communication_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_member_statements_member_id ON member_statements(member_id);
CREATE INDEX IF NOT EXISTS idx_wordpress_integrations_member_id ON wordpress_integrations(member_id);
CREATE INDEX IF NOT EXISTS idx_ad_hoc_invoices_member_id ON ad_hoc_invoices(member_id);
CREATE INDEX IF NOT EXISTS idx_ad_hoc_invoices_scheduled_date ON ad_hoc_invoices(scheduled_date);

-- Add constraints
ALTER TABLE members ADD CONSTRAINT unique_member_id UNIQUE (member_id);
ALTER TABLE package_change_history ADD CONSTRAINT check_change_date CHECK (change_date <= CURRENT_DATE);
ALTER TABLE member_statements ADD CONSTRAINT check_statement_dates CHECK (from_date <= to_date);
ALTER TABLE member_statements ADD CONSTRAINT check_balance_calculation CHECK (balance_due = total_amount - paid_amount);

-- Add comments for documentation
COMMENT ON TABLE package_change_history IS 'Tracks all package changes for members with full audit trail';
COMMENT ON TABLE communication_logs IS 'Stores all member communication history from various sources';
COMMENT ON TABLE member_statements IS 'Tracks generated PDF statements and their metadata';
COMMENT ON TABLE wordpress_integrations IS 'Manages WordPress user synchronization and integration status';
COMMENT ON TABLE ad_hoc_invoices IS 'Handles manually created and scheduled invoices outside regular billing cycles';

COMMENT ON COLUMN members.branch IS 'Fight Club SA branch location';
COMMENT ON COLUMN members.member_id IS 'Unique member identifier for Fight Club SA';
COMMENT ON COLUMN members.membership_status IS 'Current membership lifecycle status';
COMMENT ON COLUMN members.freeze_start_date IS 'Start date for membership freeze period';
COMMENT ON COLUMN members.freeze_end_date IS 'End date for membership freeze period';
COMMENT ON COLUMN members.cancellation_date IS 'Date when membership cancellation takes effect';
COMMENT ON COLUMN members.last_billing_date IS 'Final billing date before cancellation';;