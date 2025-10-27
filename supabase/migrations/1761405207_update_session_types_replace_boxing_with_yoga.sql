-- Migration: update_session_types_replace_boxing_with_yoga
-- Created at: 1761405207

-- Update session type enum: replace boxing with yoga
-- First, update any existing templates that use boxing
UPDATE schedule_templates
SET session_type = 'group_classes'
WHERE session_type = 'boxing';

-- Drop the old enum value and add the new one
ALTER TYPE session_type_enum RENAME TO session_type_enum_old;

CREATE TYPE session_type_enum AS ENUM (
  'group_classes',
  'yoga',
  'sparring',
  'open_gym',
  'run_club'
);

-- Update the column to use the new enum
ALTER TABLE schedule_templates 
  ALTER COLUMN session_type TYPE session_type_enum 
  USING session_type::text::session_type_enum;

-- Drop the old enum
DROP TYPE session_type_enum_old;

-- Update seed data: convert Boxing to Yoga template
UPDATE schedule_templates
SET 
  session_type = 'yoga',
  name = 'Morning Yoga',
  color_hex = '#8B5CF6'
WHERE name = 'Boxing Fundamentals';

-- Add a new yoga template if it doesn't exist
INSERT INTO schedule_templates (
  session_type,
  name,
  days_of_week,
  start_time,
  end_time,
  time_interval,
  location_id,
  capacity,
  color_hex,
  auto_generate,
  is_active
)
SELECT 
  'yoga',
  'Evening Yoga Flow',
  ARRAY['wednesday', 'friday'],
  '18:30:00',
  '19:30:00',
  '1hour',
  (SELECT id FROM schedule_locations WHERE name = 'Main Gym' LIMIT 1),
  20,
  '#8B5CF6',
  true,
  true
WHERE NOT EXISTS (SELECT 1 FROM schedule_templates WHERE name = 'Evening Yoga Flow');;