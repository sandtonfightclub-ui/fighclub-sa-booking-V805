-- Migration: link_emails_to_helpdesk_tickets
-- Created at: 1760281177

-- Add ticket_id to member_emails table
ALTER TABLE member_emails 
ADD COLUMN IF NOT EXISTS ticket_id UUID REFERENCES helpdesk_tickets(id);

-- Create index on ticket_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_member_emails_ticket_id ON member_emails(ticket_id);

-- Note: We're keeping delivered_at and read_at for backward compatibility
-- but they can be deprecated in future versions;