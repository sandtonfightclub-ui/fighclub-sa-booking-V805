-- Migration: create_member_dashboard_tables
-- Created at: 1760203107


-- Create member_sessions table for tracking member activity
CREATE TABLE IF NOT EXISTS member_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID REFERENCES members(id) ON DELETE CASCADE,
  session_type TEXT CHECK (session_type IN ('class', 'private', 'yoga', 'sparring')),
  session_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_member_sessions_member_id ON member_sessions(member_id);
CREATE INDEX IF NOT EXISTS idx_member_sessions_date ON member_sessions(session_date);

-- Create member_qr_codes table for unique QR codes
CREATE TABLE IF NOT EXISTS member_qr_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID UNIQUE REFERENCES members(id) ON DELETE CASCADE,
  qr_code_data TEXT UNIQUE NOT NULL,
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_member_qr_codes_member_id ON member_qr_codes(member_id);
;