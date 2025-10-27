-- Migration: add_email_tracking_and_invoice_status
-- Created at: 1760278259

-- Add email tracking fields to member_emails table
ALTER TABLE member_emails 
ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS read_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'sent';

-- Add payment_failed_at to invoices table
ALTER TABLE invoices 
ADD COLUMN IF NOT EXISTS payment_failed_at TIMESTAMP WITH TIME ZONE;;