-- Migration: remove_bellairs_incorrect_sessions
-- Created at: 1761407785


-- Remove the incorrectly generated Bellairs sessions (3-hour sessions)
-- These were created with start_time=05:00 and end_time=08:00
-- We need to regenerate them as three separate 1-hour sessions

DELETE FROM gym_sessions
WHERE location_id = '980b42e4-60e3-43e3-9e0d-f980ba972424'
  AND name = 'Bellairs 5AM'
  AND start_time = '05:00:00'
  AND end_time = '08:00:00';
;