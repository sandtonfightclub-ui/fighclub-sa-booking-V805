-- Migration: clean_unused_sessions_table
-- Created at: 1761407199


-- Clean up the old sessions table that was being used by mistake
-- The system now uses gym_sessions table for all booking operations
-- This removes the 141 sessions that were created in the wrong table

DELETE FROM sessions
WHERE created_at >= '2025-10-25 15:00:00'
  AND session_date >= CURRENT_DATE;

-- Note: This removes template-generated sessions from the wrong table
-- All active sessions are now in gym_sessions table
;