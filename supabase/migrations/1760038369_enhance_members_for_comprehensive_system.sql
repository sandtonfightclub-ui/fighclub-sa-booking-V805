-- Migration: enhance_members_for_comprehensive_system
-- Created at: 1760038369

-- Add missing columns for comprehensive membership system
ALTER TABLE members 
ADD COLUMN IF NOT EXISTS cell_phone TEXT,
ADD COLUMN IF NOT EXISTS work_phone TEXT,
ADD COLUMN IF NOT EXISTS home_phone TEXT,
ADD COLUMN IF NOT EXISTS physical_address TEXT,
ADD COLUMN IF NOT EXISTS postal_address TEXT,
ADD COLUMN IF NOT EXISTS id_number TEXT,
ADD COLUMN IF NOT EXISTS passport_number TEXT,
ADD COLUMN IF NOT EXISTS medical_aid_name TEXT,
ADD COLUMN IF NOT EXISTS medical_aid_number TEXT,
ADD COLUMN IF NOT EXISTS chosen_debit_date INTEGER CHECK (chosen_debit_date IN (1, 25)),
ADD COLUMN IF NOT EXISTS world_champ_upgrade BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS freeze_days_remaining INTEGER DEFAULT 60,
ADD COLUMN IF NOT EXISTS avatar_url TEXT,
ADD COLUMN IF NOT EXISTS ip_address INET,
ADD COLUMN IF NOT EXISTS geo_location JSONB,
ADD COLUMN IF NOT EXISTS signature_data TEXT,
ADD COLUMN IF NOT EXISTS auto_renewal_type TEXT DEFAULT 'current' CHECK (auto_renewal_type IN ('current', 'monthly')),
ADD COLUMN IF NOT EXISTS contract_start_date DATE,
ADD COLUMN IF NOT EXISTS contract_end_date DATE;

-- Ensure member_id is unique
ALTER TABLE members ADD CONSTRAINT members_member_id_unique UNIQUE (member_id);;