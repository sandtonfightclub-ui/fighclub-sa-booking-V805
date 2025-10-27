-- Migration: add_missing_signup_fields
-- Created at: 1760188671

-- Migration: add_missing_signup_fields
-- Purpose: Add all missing fields from signup form to members table for comprehensive data storage
-- Created at: 1760192199

-- Add payment method tracking
ALTER TABLE members ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20);
COMMENT ON COLUMN members.payment_method IS 'Payment method: card or debit_order';

-- Add bank details for debit orders
ALTER TABLE members ADD COLUMN IF NOT EXISTS bank_name VARCHAR(100);
ALTER TABLE members ADD COLUMN IF NOT EXISTS bank_account_number VARCHAR(50);
ALTER TABLE members ADD COLUMN IF NOT EXISTS bank_branch VARCHAR(50);
ALTER TABLE members ADD COLUMN IF NOT EXISTS bank_account_type VARCHAR(20);
COMMENT ON COLUMN members.bank_account_type IS 'Account type: checking or savings';

-- Add cardholder information (for display purposes only, no sensitive card data)
ALTER TABLE members ADD COLUMN IF NOT EXISTS cardholder_name VARCHAR(200);
ALTER TABLE members ADD COLUMN IF NOT EXISTS card_last_four VARCHAR(4);
COMMENT ON COLUMN members.card_last_four IS 'Last 4 digits of card for reference only';

-- Add parental consent fields for under-18 members
ALTER TABLE members ADD COLUMN IF NOT EXISTS parent_guardian_first_name VARCHAR(100);
ALTER TABLE members ADD COLUMN IF NOT EXISTS parent_guardian_last_name VARCHAR(100);
ALTER TABLE members ADD COLUMN IF NOT EXISTS parent_guardian_email VARCHAR(255);
ALTER TABLE members ADD COLUMN IF NOT EXISTS parent_guardian_phone VARCHAR(20);
ALTER TABLE members ADD COLUMN IF NOT EXISTS parent_guardian_id_number VARCHAR(50);
ALTER TABLE members ADD COLUMN IF NOT EXISTS parent_guardian_relationship VARCHAR(50);

-- Add additional member preferences
ALTER TABLE members ADD COLUMN IF NOT EXISTS satisfaction_guarantee_agreed BOOLEAN DEFAULT FALSE;
ALTER TABLE members ADD COLUMN IF NOT EXISTS how_did_you_hear VARCHAR(100);
ALTER TABLE members ADD COLUMN IF NOT EXISTS is_passport_holder BOOLEAN DEFAULT FALSE;

-- Add partner/duo membership tracking
ALTER TABLE members ADD COLUMN IF NOT EXISTS partner_of_member_id UUID;
ALTER TABLE members ADD COLUMN IF NOT EXISTS partner_first_name VARCHAR(100);
ALTER TABLE members ADD COLUMN IF NOT EXISTS partner_last_name VARCHAR(100);
ALTER TABLE members ADD COLUMN IF NOT EXISTS partner_email VARCHAR(255);
ALTER TABLE members ADD COLUMN IF NOT EXISTS partner_phone VARCHAR(20);
ALTER TABLE members ADD COLUMN IF NOT EXISTS partner_date_of_birth DATE;
ALTER TABLE members ADD COLUMN IF NOT EXISTS partner_id_passport_number VARCHAR(50);

COMMENT ON COLUMN members.partner_of_member_id IS 'Reference to primary member ID for duo packages';

-- Add indexes for partner relationships
CREATE INDEX IF NOT EXISTS idx_members_partner_of ON members(partner_of_member_id);

-- Add comment to table
COMMENT ON TABLE members IS 'Comprehensive member profile table storing all signup data for admin and client portal visibility';;