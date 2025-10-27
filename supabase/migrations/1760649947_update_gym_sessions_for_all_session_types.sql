-- Migration: update_gym_sessions_for_all_session_types
-- Created at: 1760649947

-- Update gym_sessions table to support all session types
DO $$ 
BEGIN
    -- Drop the old constraint if it exists
    ALTER TABLE gym_sessions DROP CONSTRAINT IF EXISTS gym_sessions_session_type_check;
    
    -- Add new constraint with all session types
    ALTER TABLE gym_sessions ADD CONSTRAINT gym_sessions_session_type_check 
    CHECK (session_type IN (
        'two_on_one',
        'one_on_one', 
        'group_boxfit',
        'open_gym',
        'yoga',
        'sparring',
        'run_club'
    ));
END $$;;