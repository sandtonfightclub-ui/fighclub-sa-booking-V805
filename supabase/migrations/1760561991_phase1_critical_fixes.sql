-- Migration: phase1_critical_fixes
-- Created at: 1760561991

-- Phase 1: Critical Fixes Migration
-- Date: 2025-10-16
-- Purpose: Fix trainer data, prepare for package benefits and schedules

-- Step 1: Delete existing trainers (5 unlinked trainers)
DELETE FROM trainers WHERE club_id IS NULL OR staff_user_id IS NULL;

-- Step 2: Note - New trainers will be created via Python script
-- This allows for proper password generation and staff user creation

-- Step 3: Add package benefits tracking columns if not exists
DO $$ 
BEGIN
    -- Add columns for tracking package usage
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'members' AND column_name = 'monthly_classes_used') THEN
        ALTER TABLE members ADD COLUMN monthly_classes_used INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'members' AND column_name = 'monthly_open_gym_used') THEN
        ALTER TABLE members ADD COLUMN monthly_open_gym_used INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'members' AND column_name = 'monthly_yoga_used') THEN
        ALTER TABLE members ADD COLUMN monthly_yoga_used INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'members' AND column_name = 'monthly_sparring_used') THEN
        ALTER TABLE members ADD COLUMN monthly_sparring_used INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'members' AND column_name = 'monthly_run_club_used') THEN
        ALTER TABLE members ADD COLUMN monthly_run_club_used INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'members' AND column_name = 'monthly_one_on_one_used') THEN
        ALTER TABLE members ADD COLUMN monthly_one_on_one_used INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'members' AND column_name = 'monthly_two_on_one_used') THEN
        ALTER TABLE members ADD COLUMN monthly_two_on_one_used INTEGER DEFAULT 0;
    END IF;
END $$;

-- Step 4: Add package benefits definition columns to packages table
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'packages' AND column_name = 'unlimited_classes') THEN
        ALTER TABLE packages ADD COLUMN unlimited_classes BOOLEAN DEFAULT FALSE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'packages' AND column_name = 'unlimited_open_gym') THEN
        ALTER TABLE packages ADD COLUMN unlimited_open_gym BOOLEAN DEFAULT FALSE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'packages' AND column_name = 'monthly_yoga_limit') THEN
        ALTER TABLE packages ADD COLUMN monthly_yoga_limit INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'packages' AND column_name = 'monthly_sparring_limit') THEN
        ALTER TABLE packages ADD COLUMN monthly_sparring_limit INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'packages' AND column_name = 'monthly_run_club_limit') THEN
        ALTER TABLE packages ADD COLUMN monthly_run_club_limit INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'packages' AND column_name = 'sessions_per_week') THEN
        ALTER TABLE packages ADD COLUMN sessions_per_week INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'packages' AND column_name = 'monthly_personal_sessions') THEN
        ALTER TABLE packages ADD COLUMN monthly_personal_sessions INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'packages' AND column_name = 'is_duo_package') THEN
        ALTER TABLE packages ADD COLUMN is_duo_package BOOLEAN DEFAULT FALSE;
    END IF;
END $$;

-- Step 5: Add trainer off-days and holiday management tables
CREATE TABLE IF NOT EXISTS trainer_off_days (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trainer_id UUID REFERENCES trainers(id) ON DELETE CASCADE,
    off_date DATE NOT NULL,
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(trainer_id, off_date)
);

CREATE TABLE IF NOT EXISTS gym_holidays (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    holiday_date DATE NOT NULL UNIQUE,
    holiday_name TEXT NOT NULL,
    affects_all_locations BOOLEAN DEFAULT TRUE,
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 6: Ensure QR codes table has proper structure
CREATE TABLE IF NOT EXISTS member_qr_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID REFERENCES members(id) ON DELETE CASCADE UNIQUE,
    qr_code_data TEXT NOT NULL UNIQUE,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_scanned_at TIMESTAMP WITH TIME ZONE
);

-- Step 7: Create QR code scan logs table
CREATE TABLE IF NOT EXISTS qr_scan_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID REFERENCES members(id) ON DELETE CASCADE,
    qr_code_id UUID REFERENCES member_qr_codes(id) ON DELETE CASCADE,
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    scanned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    scan_type TEXT DEFAULT 'entry'
);

COMMENT ON TABLE trainer_off_days IS 'Tracks individual trainer off days';
COMMENT ON TABLE gym_holidays IS 'Tracks gym-wide holidays and closures';
COMMENT ON TABLE qr_scan_logs IS 'Logs all QR code scans for member check-ins';;