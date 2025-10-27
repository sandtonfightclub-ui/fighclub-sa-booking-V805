-- Migration: fix_chat_rls_policies
-- Created at: 1761088829

-- Fix RLS policies for chat system to allow guest/anonymous users

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Members can view their own messages" ON chat_messages;
DROP POLICY IF EXISTS "Members can insert their own messages" ON chat_messages;

-- Allow anyone (including anonymous users) to view messages in any session
CREATE POLICY "Anyone can view messages"
  ON chat_messages
  FOR SELECT
  USING (true);

-- Allow anyone (including anonymous users) to insert messages
CREATE POLICY "Anyone can insert messages"
  ON chat_messages
  FOR INSERT
  WITH CHECK (true);

-- Allow anyone to view chat sessions
CREATE POLICY "Anyone can view chat sessions"
  ON chat_sessions
  FOR SELECT
  USING (true);

-- Allow anyone to update chat sessions (for last_message_at)
CREATE POLICY "Anyone can update chat sessions"
  ON chat_sessions
  FOR UPDATE
  USING (true);;