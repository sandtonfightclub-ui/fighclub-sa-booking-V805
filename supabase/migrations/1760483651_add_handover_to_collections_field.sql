-- Migration: add_handover_to_collections_field
-- Created at: 1760483651

ALTER TABLE members ADD COLUMN IF NOT EXISTS handover_to_collections BOOLEAN DEFAULT FALSE;
ALTER TABLE members ADD COLUMN IF NOT EXISTS consecutive_missed_payments INTEGER DEFAULT 0;
ALTER TABLE members ADD COLUMN IF NOT EXISTS handover_date DATE;;