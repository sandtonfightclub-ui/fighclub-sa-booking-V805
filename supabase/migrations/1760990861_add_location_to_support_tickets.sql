-- Migration: add_location_to_support_tickets
-- Created at: 1760990861

-- Add location_id column to support_tickets if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'support_tickets' AND column_name = 'location_id'
  ) THEN
    ALTER TABLE support_tickets ADD COLUMN location_id UUID REFERENCES locations(id);
    CREATE INDEX IF NOT EXISTS idx_support_tickets_location ON support_tickets(location_id);
  END IF;
END $$;;