-- Migration: fix_session_types_drop_constraint_first
-- Created at: 1760649977

-- Drop the old constraint first
ALTER TABLE gym_sessions DROP CONSTRAINT IF EXISTS gym_sessions_session_type_check;

-- Now update existing session types to match new schema
UPDATE gym_sessions 
SET session_type = 'yoga' 
WHERE session_type = 'group_yoga';

UPDATE gym_sessions 
SET session_type = 'group_boxfit' 
WHERE session_type = 'group_class';

UPDATE gym_sessions 
SET session_type = 'sparring' 
WHERE session_type = 'group_sparring';

-- Update private_session to one_on_one (default)
UPDATE gym_sessions 
SET session_type = 'one_on_one' 
WHERE session_type = 'private_session';

-- Now add the new constraint with all session types
ALTER TABLE gym_sessions ADD CONSTRAINT gym_sessions_session_type_check 
CHECK (session_type IN (
    'two_on_one',
    'one_on_one', 
    'group_boxfit',
    'open_gym',
    'yoga',
    'sparring',
    'run_club'
));;