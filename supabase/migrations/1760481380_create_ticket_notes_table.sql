-- Migration: create_ticket_notes_table
-- Created at: 1760481380


-- Create ticket notes table for conversation history
CREATE TABLE IF NOT EXISTS public.ticket_notes (
  id BIGSERIAL PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  author_id UUID REFERENCES public.admin_users(id) ON DELETE SET NULL,
  author_name VARCHAR(255) NOT NULL,
  author_email VARCHAR(255),
  is_internal BOOLEAN DEFAULT false,
  is_customer_response BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_ticket_notes_ticket_id ON public.ticket_notes(ticket_id);
CREATE INDEX IF NOT EXISTS idx_ticket_notes_created_at ON public.ticket_notes(created_at DESC);

-- Enable RLS
ALTER TABLE public.ticket_notes ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users
CREATE POLICY "Allow authenticated users to view ticket notes" ON public.ticket_notes
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to insert ticket notes" ON public.ticket_notes
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to update their own notes" ON public.ticket_notes
  FOR UPDATE
  USING (auth.role() = 'authenticated');

-- Add comment
COMMENT ON TABLE public.ticket_notes IS 'Stores conversation history and notes for support tickets';
;