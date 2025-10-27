-- Migration: create_trainer_schedules
-- Created at: 1760562509

INSERT INTO trainer_schedules (trainer_id, day_of_week, start_time, end_time, is_available)
SELECT t.id as trainer_id, slots.day_of_week, slots.start_time, slots.end_time, TRUE as is_available
FROM trainers t
CROSS JOIN (
    SELECT 'monday' as day_of_week, '05:00'::TIME as start_time, '06:00'::TIME as end_time UNION ALL
    SELECT 'monday', '06:00'::TIME, '07:00'::TIME UNION ALL SELECT 'monday', '07:00'::TIME, '08:00'::TIME UNION ALL
    SELECT 'monday', '08:00'::TIME, '09:00'::TIME UNION ALL SELECT 'monday', '09:00'::TIME, '10:00'::TIME UNION ALL
    SELECT 'monday', '11:00'::TIME, '12:00'::TIME UNION ALL SELECT 'monday', '12:00'::TIME, '13:00'::TIME UNION ALL
    SELECT 'monday', '13:00'::TIME, '14:00'::TIME UNION ALL SELECT 'monday', '14:00'::TIME, '15:00'::TIME UNION ALL
    SELECT 'monday', '15:00'::TIME, '16:00'::TIME UNION ALL SELECT 'monday', '16:00'::TIME, '17:00'::TIME UNION ALL
    SELECT 'monday', '17:00'::TIME, '18:00'::TIME UNION ALL SELECT 'monday', '18:00'::TIME, '19:00'::TIME UNION ALL
    SELECT 'monday', '19:00'::TIME, '20:00'::TIME UNION ALL SELECT 'monday', '20:00'::TIME, '21:00'::TIME UNION ALL
    SELECT 'tuesday', '05:00'::TIME, '06:00'::TIME UNION ALL SELECT 'tuesday', '06:00'::TIME, '07:00'::TIME UNION ALL
    SELECT 'tuesday', '07:00'::TIME, '08:00'::TIME UNION ALL SELECT 'tuesday', '08:00'::TIME, '09:00'::TIME UNION ALL
    SELECT 'tuesday', '09:00'::TIME, '10:00'::TIME UNION ALL SELECT 'tuesday', '11:00'::TIME, '12:00'::TIME UNION ALL
    SELECT 'tuesday', '12:00'::TIME, '13:00'::TIME UNION ALL SELECT 'tuesday', '13:00'::TIME, '14:00'::TIME UNION ALL
    SELECT 'tuesday', '14:00'::TIME, '15:00'::TIME UNION ALL SELECT 'tuesday', '15:00'::TIME, '16:00'::TIME UNION ALL
    SELECT 'tuesday', '16:00'::TIME, '17:00'::TIME UNION ALL SELECT 'tuesday', '17:00'::TIME, '18:00'::TIME UNION ALL
    SELECT 'tuesday', '18:00'::TIME, '19:00'::TIME UNION ALL SELECT 'tuesday', '19:00'::TIME, '20:00'::TIME UNION ALL
    SELECT 'tuesday', '20:00'::TIME, '21:00'::TIME UNION ALL
    SELECT 'wednesday', '05:00'::TIME, '06:00'::TIME UNION ALL SELECT 'wednesday', '06:00'::TIME, '07:00'::TIME UNION ALL
    SELECT 'wednesday', '07:00'::TIME, '08:00'::TIME UNION ALL SELECT 'wednesday', '08:00'::TIME, '09:00'::TIME UNION ALL
    SELECT 'wednesday', '09:00'::TIME, '10:00'::TIME UNION ALL SELECT 'wednesday', '11:00'::TIME, '12:00'::TIME UNION ALL
    SELECT 'wednesday', '12:00'::TIME, '13:00'::TIME UNION ALL SELECT 'wednesday', '13:00'::TIME, '14:00'::TIME UNION ALL
    SELECT 'wednesday', '14:00'::TIME, '15:00'::TIME UNION ALL SELECT 'wednesday', '15:00'::TIME, '16:00'::TIME UNION ALL
    SELECT 'wednesday', '16:00'::TIME, '17:00'::TIME UNION ALL SELECT 'wednesday', '17:00'::TIME, '18:00'::TIME UNION ALL
    SELECT 'wednesday', '18:00'::TIME, '19:00'::TIME UNION ALL SELECT 'wednesday', '19:00'::TIME, '20:00'::TIME UNION ALL
    SELECT 'wednesday', '20:00'::TIME, '21:00'::TIME UNION ALL
    SELECT 'thursday', '05:00'::TIME, '06:00'::TIME UNION ALL SELECT 'thursday', '06:00'::TIME, '07:00'::TIME UNION ALL
    SELECT 'thursday', '07:00'::TIME, '08:00'::TIME UNION ALL SELECT 'thursday', '08:00'::TIME, '09:00'::TIME UNION ALL
    SELECT 'thursday', '09:00'::TIME, '10:00'::TIME UNION ALL SELECT 'thursday', '11:00'::TIME, '12:00'::TIME UNION ALL
    SELECT 'thursday', '12:00'::TIME, '13:00'::TIME UNION ALL SELECT 'thursday', '13:00'::TIME, '14:00'::TIME UNION ALL
    SELECT 'thursday', '14:00'::TIME, '15:00'::TIME UNION ALL SELECT 'thursday', '15:00'::TIME, '16:00'::TIME UNION ALL
    SELECT 'thursday', '16:00'::TIME, '17:00'::TIME UNION ALL SELECT 'thursday', '17:00'::TIME, '18:00'::TIME UNION ALL
    SELECT 'thursday', '18:00'::TIME, '19:00'::TIME UNION ALL SELECT 'thursday', '19:00'::TIME, '20:00'::TIME UNION ALL
    SELECT 'thursday', '20:00'::TIME, '21:00'::TIME UNION ALL
    SELECT 'friday', '05:00'::TIME, '06:00'::TIME UNION ALL SELECT 'friday', '06:00'::TIME, '07:00'::TIME UNION ALL
    SELECT 'friday', '07:00'::TIME, '08:00'::TIME UNION ALL SELECT 'friday', '08:00'::TIME, '09:00'::TIME UNION ALL
    SELECT 'friday', '09:00'::TIME, '10:00'::TIME UNION ALL SELECT 'friday', '11:00'::TIME, '12:00'::TIME UNION ALL
    SELECT 'friday', '12:00'::TIME, '13:00'::TIME UNION ALL SELECT 'friday', '13:00'::TIME, '14:00'::TIME UNION ALL
    SELECT 'friday', '14:00'::TIME, '15:00'::TIME UNION ALL SELECT 'friday', '15:00'::TIME, '16:00'::TIME UNION ALL
    SELECT 'friday', '16:00'::TIME, '17:00'::TIME UNION ALL SELECT 'friday', '17:00'::TIME, '18:00'::TIME UNION ALL
    SELECT 'friday', '18:00'::TIME, '19:00'::TIME UNION ALL SELECT 'friday', '19:00'::TIME, '20:00'::TIME UNION ALL
    SELECT 'friday', '20:00'::TIME, '21:00'::TIME UNION ALL
    SELECT 'saturday', '07:00'::TIME, '08:00'::TIME UNION ALL SELECT 'saturday', '08:00'::TIME, '09:00'::TIME UNION ALL
    SELECT 'saturday', '09:00'::TIME, '10:00'::TIME UNION ALL SELECT 'saturday', '11:00'::TIME, '12:00'::TIME UNION ALL
    SELECT 'saturday', '12:00'::TIME, '13:00'::TIME
) slots WHERE t.club_id IS NOT NULL;;