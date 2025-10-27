-- Migration: enhance_helpdesk_tickets_table
-- Created at: 1760281160

-- Add missing columns to helpdesk_tickets table
ALTER TABLE helpdesk_tickets 
ADD COLUMN IF NOT EXISTS ticket_number VARCHAR(50) UNIQUE,
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP WITH TIME ZONE;

-- Create index on ticket_number for faster lookups
CREATE INDEX IF NOT EXISTS idx_helpdesk_tickets_ticket_number ON helpdesk_tickets(ticket_number);

-- Create index on member_id for faster member lookups
CREATE INDEX IF NOT EXISTS idx_helpdesk_tickets_member_id ON helpdesk_tickets(member_id);;