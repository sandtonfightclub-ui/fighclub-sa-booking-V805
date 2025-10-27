-- Migration: add_gym_sessions_coach_fk
-- Created at: 1760469883

ALTER TABLE gym_sessions
ADD CONSTRAINT gym_sessions_coach_id_fkey 
FOREIGN KEY (coach_id) 
REFERENCES coaches(id) 
ON DELETE SET NULL;;