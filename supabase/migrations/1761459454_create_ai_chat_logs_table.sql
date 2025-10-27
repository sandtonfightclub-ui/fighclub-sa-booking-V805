-- Migration: create_ai_chat_logs_table
-- Created at: 1761459454


-- Create table for storing AI chat conversation history
CREATE TABLE IF NOT EXISTS ai_chat_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  user_email TEXT,
  user_role TEXT,
  message_type TEXT NOT NULL CHECK (message_type IN ('user', 'assistant', 'system')),
  message_content TEXT NOT NULL,
  context_data JSONB DEFAULT '{}'::jsonb,
  tokens_used INTEGER DEFAULT 0,
  response_time_ms INTEGER,
  conversation_id UUID NOT NULL,
  bookmarked BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster conversation retrieval
CREATE INDEX idx_ai_chat_logs_conversation ON ai_chat_logs(conversation_id, created_at);
CREATE INDEX idx_ai_chat_logs_user ON ai_chat_logs(user_id, created_at);
CREATE INDEX idx_ai_chat_logs_bookmarked ON ai_chat_logs(bookmarked) WHERE bookmarked = true;

-- Enable RLS
ALTER TABLE ai_chat_logs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Allow authenticated users to view their own chats"
  ON ai_chat_logs FOR SELECT
  USING (auth.role() = 'authenticated' OR auth.role() = 'service_role');

CREATE POLICY "Allow authenticated users to insert their own chats"
  ON ai_chat_logs FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' OR auth.role() = 'service_role');

CREATE POLICY "Allow authenticated users to update their own chats"
  ON ai_chat_logs FOR UPDATE
  USING (auth.role() = 'authenticated' OR auth.role() = 'service_role');

COMMENT ON TABLE ai_chat_logs IS 'Stores conversation history between users and the AI assistant';
;