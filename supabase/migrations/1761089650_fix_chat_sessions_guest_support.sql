-- Migration: fix_chat_sessions_guest_support
-- Created at: 1761089650

-- Add missing columns for guest chat support
ALTER TABLE chat_sessions 
ADD COLUMN IF NOT EXISTS sender_name TEXT,
ADD COLUMN IF NOT EXISTS sender_email TEXT;

-- Add missing columns for support tickets
ALTER TABLE support_tickets
ADD COLUMN IF NOT EXISTS customer_name TEXT,
ADD COLUMN IF NOT EXISTS customer_email TEXT;;