-- Migration: add_attendance_tracking
-- Created at: 1760771046

ALTER TABLE gym_bookings ADD COLUMN IF NOT EXISTS attended BOOLEAN DEFAULT false;
ALTER TABLE gym_bookings ADD COLUMN IF NOT EXISTS attendance_time TIMESTAMPTZ;
ALTER TABLE gym_bookings ADD COLUMN IF NOT EXISTS booked_by_staff_id UUID REFERENCES staff_users(id);;