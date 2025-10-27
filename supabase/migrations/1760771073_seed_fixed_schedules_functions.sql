-- Migration: seed_fixed_schedules_functions
-- Created at: 1760771073

CREATE OR REPLACE FUNCTION seed_fixed_schedules_for_location(p_location_id UUID)
RETURNS JSON AS $$
DECLARE
  schedule_count INTEGER := 0;
BEGIN
  INSERT INTO fixed_schedules (session_type, name, location_id, day_of_week, start_time, max_capacity)
  SELECT 'group_boxfit', 'Group Class - ' || to_char(time_val, 'HH:MI AM'), p_location_id, day_val, time_val, 25
  FROM unnest(ARRAY[1,2,3,4,5]) AS day_val,
       unnest(ARRAY[
         '05:00'::TIME, '06:00'::TIME, '07:00'::TIME, '08:00'::TIME, '09:00'::TIME,
         '12:30'::TIME, '16:00'::TIME, '17:00'::TIME, '18:00'::TIME, '19:00'::TIME
       ]) AS time_val;
  
  GET DIAGNOSTICS schedule_count = ROW_COUNT;
  
  INSERT INTO fixed_schedules (session_type, name, location_id, day_of_week, start_time, max_capacity)
  VALUES
    ('group_boxfit', 'Group Class - 07:00 AM', p_location_id, 6, '07:00'::TIME, 25),
    ('group_boxfit', 'Group Class - 08:00 AM', p_location_id, 6, '08:00'::TIME, 25),
    ('group_boxfit', 'Group Class - 09:00 AM', p_location_id, 6, '09:00'::TIME, 25);
  
  schedule_count := schedule_count + 3;
  
  INSERT INTO fixed_schedules (session_type, name, location_id, day_of_week, start_time, max_capacity)
  VALUES ('yoga', 'Yoga Class', p_location_id, 6, '10:00'::TIME, 25);
  
  schedule_count := schedule_count + 1;
  
  INSERT INTO fixed_schedules (session_type, name, location_id, day_of_week, start_time, max_capacity)
  VALUES ('sparring', 'Sparring Session', p_location_id, 6, '11:00'::TIME, 25);
  
  schedule_count := schedule_count + 1;
  
  INSERT INTO fixed_schedules (session_type, name, location_id, day_of_week, start_time, max_capacity)
  VALUES ('run_club', 'Run Club', p_location_id, 6, '07:00'::TIME, 25);
  
  schedule_count := schedule_count + 1;
  
  RETURN json_build_object(
    'success', true,
    'location_id', p_location_id,
    'schedules_created', schedule_count,
    'message', schedule_count || ' fixed schedules created for location'
  );
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION seed_all_locations_fixed_schedules()
RETURNS JSON AS $$
DECLARE
  location_record RECORD;
  total_count INTEGER := 0;
  result JSON;
BEGIN
  FOR location_record IN
    SELECT id FROM locations WHERE is_active = true OR is_active IS NULL
  LOOP
    SELECT seed_fixed_schedules_for_location(location_record.id) INTO result;
    total_count := total_count + (result->>'schedules_created')::INTEGER;
  END LOOP;
  
  RETURN json_build_object(
    'success', true,
    'total_schedules_created', total_count,
    'message', total_count || ' fixed schedules created across all locations'
  );
END;
$$ LANGUAGE plpgsql;;