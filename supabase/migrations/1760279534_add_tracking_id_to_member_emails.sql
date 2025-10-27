-- Migration: add_tracking_id_to_member_emails
-- Created at: 1760279534

ALTER TABLE member_emails ADD COLUMN IF NOT EXISTS tracking_id UUID;;