-- Migration: add_bulk_email_support
-- Created at: 1760444702

-- Add support for bulk email functionality and suspended status

-- Create bulk_email_campaigns table
CREATE TABLE IF NOT EXISTS bulk_email_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    sender_id UUID NOT NULL,
    recipient_count INTEGER DEFAULT 0,
    sent_count INTEGER DEFAULT 0,
    failed_count INTEGER DEFAULT 0,
    status VARCHAR(50) DEFAULT 'sending'
);

-- Add bulk_campaign_id to member_emails table
ALTER TABLE member_emails 
ADD COLUMN IF NOT EXISTS bulk_campaign_id UUID;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_member_emails_bulk_campaign 
ON member_emails(bulk_campaign_id);

CREATE INDEX IF NOT EXISTS idx_bulk_campaigns_created_at 
ON bulk_email_campaigns(created_at DESC);

-- Note: membership_status is varchar, so 'suspended' can be added without schema changes
-- The application will handle the new status value;