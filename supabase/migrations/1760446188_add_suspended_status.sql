-- Migration: add_suspended_status
-- Created at: 1760446188

-- Add 'suspended' status to membership_status enum
ALTER TYPE membership_status ADD VALUE IF NOT EXISTS 'suspended';

-- Add comment explaining when to use suspended status
COMMENT ON TYPE membership_status IS 'Member status: active, frozen, cancelled, pending, suspended (for past due payments)';;