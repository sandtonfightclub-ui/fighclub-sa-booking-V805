-- Migration: add_run_club_session_type
-- Created at: 1760482329

INSERT INTO session_types (name, description, duration_minutes, max_participants, color)
VALUES ('Run Club', 'Group running sessions for fitness and endurance', 60, 20, '#10B981')
ON CONFLICT (name) DO NOTHING;;