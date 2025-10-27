-- Migration: create_referrals_table
-- Created at: 1761343182


-- Create referrals table for friend referral system
CREATE TABLE IF NOT EXISTS referrals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    referrer_id UUID NOT NULL,
    friend_name VARCHAR(255) NOT NULL,
    friend_surname VARCHAR(255) NOT NULL,
    friend_email VARCHAR(255) NOT NULL,
    friend_phone VARCHAR(50),
    status VARCHAR(50) DEFAULT 'pending',
    ticket_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    joined_at TIMESTAMP WITH TIME ZONE
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_referrals_referrer_id ON referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_friend_email ON referrals(friend_email);
CREATE INDEX IF NOT EXISTS idx_referrals_status ON referrals(status);

-- Add RLS policies for referrals table
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;

-- Members can view their own referrals
CREATE POLICY "Members can view own referrals" ON referrals
    FOR SELECT USING (
        auth.role() IN ('anon', 'service_role') AND
        referrer_id IN (SELECT id FROM members WHERE user_id = auth.uid())
    );

-- Allow insert via edge functions (both anon and service_role)
CREATE POLICY "Allow referral insert via edge function" ON referrals
    FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));

-- Allow update for status changes
CREATE POLICY "Allow referral status updates" ON referrals
    FOR UPDATE USING (auth.role() IN ('anon', 'service_role'));
;