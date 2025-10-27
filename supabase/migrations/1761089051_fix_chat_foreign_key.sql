-- Migration: fix_chat_foreign_key
-- Created at: 1761089051

-- Fix the foreign key to point to chat_sessions instead of chat_conversations

-- Drop the old foreign key constraint
ALTER TABLE chat_messages 
DROP CONSTRAINT IF EXISTS chat_messages_conversation_id_fkey;

-- Add new foreign key pointing to chat_sessions
ALTER TABLE chat_messages 
ADD CONSTRAINT chat_messages_conversation_id_fkey 
FOREIGN KEY (conversation_id) 
REFERENCES chat_sessions(id) 
ON DELETE CASCADE;

-- Drop the old chat_conversations table if it exists
DROP TABLE IF EXISTS chat_conversations CASCADE;;