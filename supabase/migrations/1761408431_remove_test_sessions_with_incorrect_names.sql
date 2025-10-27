-- Migration: remove_test_sessions_with_incorrect_names
-- Created at: 1761408431

-- Remove old test sessions with incorrect naming
DELETE FROM gym_sessions 
WHERE name LIKE '%Test%' 
   OR name LIKE '%GROUP BOXFIT%' 
   OR name = 'GROUP BOXFIT';;