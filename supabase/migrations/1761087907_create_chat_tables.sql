-- Migration: create_chat_tables
-- Created at: 1761087907

CREATE TABLE IF NOT EXISTS chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID REFERENCES members(id) ON DELETE SET NULL,
  member_name TEXT,
  member_email TEXT,
  sender_name TEXT,
  sender_email TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('staff', 'member')),
  sender_id UUID,
  sender_name TEXT NOT NULL,
  message TEXT NOT NULL,
  read_by_member BOOLEAN NOT NULL DEFAULT false,
  read_by_staff BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_sessions_member_id ON chat_sessions(member_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_status ON chat_sessions(status);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_last_message_at ON chat_sessions(last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation_id ON chat_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);

ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff can view all chat sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Staff can insert chat sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Staff can update chat sessions" ON chat_sessions;
DROP POLICY IF EXISTS "Staff can view all messages" ON chat_messages;
DROP POLICY IF EXISTS "Staff can insert messages" ON chat_messages;
DROP POLICY IF EXISTS "Staff can update messages" ON chat_messages;
DROP POLICY IF EXISTS "Members can view their own messages" ON chat_messages;
DROP POLICY IF EXISTS "Members can insert their own messages" ON chat_messages;

CREATE POLICY "Staff can view all chat sessions" ON chat_sessions FOR SELECT USING (true);
CREATE POLICY "Staff can insert chat sessions" ON chat_sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Staff can update chat sessions" ON chat_sessions FOR UPDATE USING (true);
CREATE POLICY "Staff can view all messages" ON chat_messages FOR SELECT USING (true);
CREATE POLICY "Staff can insert messages" ON chat_messages FOR INSERT WITH CHECK (true);
CREATE POLICY "Staff can update messages" ON chat_messages FOR UPDATE USING (true);
CREATE POLICY "Members can view their own messages" ON chat_messages FOR SELECT USING (conversation_id IN (SELECT id FROM chat_sessions WHERE member_id = auth.uid()));
CREATE POLICY "Members can insert their own messages" ON chat_messages FOR INSERT WITH CHECK (conversation_id IN (SELECT id FROM chat_sessions WHERE member_id = auth.uid()) AND sender_type = 'member');;