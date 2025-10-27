-- Migration: fix_reset_allocations_function
-- Created at: 1760775887

-- Fix reset_monthly_allocations function to use correct member ID field
CREATE OR REPLACE FUNCTION reset_monthly_allocations()
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  member_record RECORD;
  benefit_record RECORD;
  reset_count INTEGER := 0;
  allocation_updates JSON;
BEGIN
  FOR member_record IN
    SELECT m.id, m.package_id  -- Changed from m.member_id to m.id
    FROM members m
    WHERE m.membership_status = 'active'
      AND m.package_id IS NOT NULL
  LOOP
    
    IF NOT EXISTS (
      SELECT 1 FROM member_benefit_allocations
      WHERE member_id = member_record.id  -- Changed from member_record.member_id to member_record.id
        AND EXTRACT(MONTH FROM last_reset_date) = EXTRACT(MONTH FROM CURRENT_DATE)
        AND EXTRACT(YEAR FROM last_reset_date) = EXTRACT(YEAR FROM CURRENT_DATE)
    ) THEN
      
      allocation_updates := json_build_object(
        'one_on_one_remaining', COALESCE((SELECT allocation_count FROM package_benefits WHERE package_id = member_record.package_id AND session_type = 'one_on_one'), 0),
        'two_on_one_remaining', COALESCE((SELECT allocation_count FROM package_benefits WHERE package_id = member_record.package_id AND session_type = 'two_on_one'), 0),
        'group_classes_remaining', COALESCE((SELECT allocation_count FROM package_benefits WHERE package_id = member_record.package_id AND session_type = 'group_boxfit'), 0),
        'yoga_class_remaining', COALESCE((SELECT allocation_count FROM package_benefits WHERE package_id = member_record.package_id AND session_type = 'yoga_class'), 0),
        'sparring_remaining', COALESCE((SELECT allocation_count FROM package_benefits WHERE package_id = member_record.package_id AND session_type = 'sparring'), 0),
        'run_club_remaining', COALESCE((SELECT allocation_count FROM package_benefits WHERE package_id = member_record.package_id AND session_type = 'run_club'), 0),
        'open_gym_remaining', COALESCE((SELECT allocation_count FROM package_benefits WHERE package_id = member_record.package_id AND session_type = 'open_gym'), 0)
      );
      
      INSERT INTO member_benefit_allocations (
        member_id,
        package_id,
        one_on_one_remaining,
        two_on_one_remaining,
        group_classes_remaining,
        yoga_class_remaining,
        sparring_remaining,
        run_club_remaining,
        open_gym_remaining,
        last_reset_date
      ) VALUES (
        member_record.id,  -- Changed from member_record.member_id to member_record.id
        member_record.package_id,
        (allocation_updates->>'one_on_one_remaining')::INTEGER,
        (allocation_updates->>'two_on_one_remaining')::INTEGER,
        (allocation_updates->>'group_classes_remaining')::INTEGER,
        (allocation_updates->>'yoga_class_remaining')::INTEGER,
        (allocation_updates->>'sparring_remaining')::INTEGER,
        (allocation_updates->>'run_club_remaining')::INTEGER,
        (allocation_updates->>'open_gym_remaining')::INTEGER,
        CURRENT_DATE
      )
      ON CONFLICT (member_id) DO UPDATE SET
        one_on_one_remaining = EXCLUDED.one_on_one_remaining,
        two_on_one_remaining = EXCLUDED.two_on_one_remaining,
        group_classes_remaining = EXCLUDED.group_classes_remaining,
        yoga_class_remaining = EXCLUDED.yoga_class_remaining,
        sparring_remaining = EXCLUDED.sparring_remaining,
        run_club_remaining = EXCLUDED.run_club_remaining,
        open_gym_remaining = EXCLUDED.open_gym_remaining,
        last_reset_date = CURRENT_DATE,
        updated_at = NOW();
      
      reset_count := reset_count + 1;
    END IF;
  END LOOP;
  
  RETURN json_build_object(
    'success', true,
    'members_reset', reset_count,
    'message', reset_count || ' member allocations have been reset'
  );
END;
$$;;