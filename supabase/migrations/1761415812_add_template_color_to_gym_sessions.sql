-- Migration: add_template_color_to_gym_sessions
-- Created at: 1761415812

-- Migration: add_template_color_to_gym_sessions
-- Add template_color column to gym_sessions table to store colors from schedule templates

ALTER TABLE gym_sessions 
ADD COLUMN IF NOT EXISTS template_color VARCHAR(7);

-- Add comment for documentation
COMMENT ON COLUMN gym_sessions.template_color IS 'Color hex code from schedule template (e.g., #3B82F6) for calendar display consistency';;