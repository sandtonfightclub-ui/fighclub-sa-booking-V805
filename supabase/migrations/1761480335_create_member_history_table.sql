-- Migration: create_member_history_table
-- Created at: 1761480335

-- Create member_history table to track all member changes
CREATE TABLE IF NOT EXISTS member_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id VARCHAR(255) NOT NULL,
    action_type VARCHAR(50) NOT NULL, -- 'profile_update', 'package_change', 'freeze', 'cancel', 'reactivate', 'payment_method_change'
    action_description TEXT NOT NULL,
    old_values JSONB,
    new_values JSONB,
    staff_member_name VARCHAR(255),
    staff_member_id VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add RLS policies
ALTER TABLE member_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated users to read member history" ON member_history
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to insert member history" ON member_history
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_member_history_member_id ON member_history(member_id);
CREATE INDEX IF NOT EXISTS idx_member_history_created_at ON member_history(created_at DESC);;