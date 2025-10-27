-- Migration: add_package_position_and_overusage
-- Created at: 1760996033

-- Add position field and ensure overusage pricing exists
ALTER TABLE packages
  ADD COLUMN IF NOT EXISTS position INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS overusage_price NUMERIC(10,2) DEFAULT 0;

-- Add index for position-based ordering
CREATE INDEX IF NOT EXISTS idx_packages_position ON packages(package_type, position);

COMMENT ON COLUMN packages.position IS 'Display order within package_type group (1, 2, 3...)';
COMMENT ON COLUMN packages.overusage_price IS 'Price charged per session when member exceeds benefit allocation';;