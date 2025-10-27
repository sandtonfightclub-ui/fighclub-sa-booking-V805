-- Migration: 0015_add_password_salt_column
-- Created at: 1760998733

ALTER TABLE public.staff_users ADD COLUMN IF NOT EXISTS password_salt TEXT;;