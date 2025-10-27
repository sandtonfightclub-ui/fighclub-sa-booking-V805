-- Migration: add_run_club_session_type
-- Created at: 1760482340

INSERT INTO session_types (name, description, duration_minutes, max_capacity, requires_trainer, price_per_session, is_group_class, is_active)
VALUES ('Run Club', 'Group running sessions for fitness and endurance', 60, 20, true, 15.00, true, true)
ON CONFLICT (name) DO NOTHING;;