-- Migration: create_member_connections_table
-- Created at: 1760202230


CREATE TABLE IF NOT EXISTS member_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  friend_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(member_id, friend_id)
);

CREATE INDEX IF NOT EXISTS idx_member_connections_member_id ON member_connections(member_id);
CREATE INDEX IF NOT EXISTS idx_member_connections_friend_id ON member_connections(friend_id);
CREATE INDEX IF NOT EXISTS idx_member_connections_status ON member_connections(status);
;