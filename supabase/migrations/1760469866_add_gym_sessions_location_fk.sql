-- Migration: add_gym_sessions_location_fk
-- Created at: 1760469866

ALTER TABLE gym_sessions
ADD CONSTRAINT gym_sessions_location_id_fkey 
FOREIGN KEY (location_id) 
REFERENCES locations(id) 
ON DELETE CASCADE;;