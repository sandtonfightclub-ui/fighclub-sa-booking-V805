-- Migration: fix_chat_guest_sender_id
-- Created at: 1761090537


-- Allow sender_id to be NULL for guest users
ALTER TABLE public.chat_messages 
ALTER COLUMN sender_id DROP NOT NULL;

COMMENT ON COLUMN public.chat_messages.sender_id IS 'NULL for guest users, UUID for members';
;