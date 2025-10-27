-- Migration: trainers_batch_3
-- Created at: 1760562390

INSERT INTO trainers (first_name, last_name, email, phone, club_id, specialties, hire_date, status, hourly_rate)
VALUES
('Trainer21', 'Centurion1', 'trainer21@centurionfightclub.com', '+27100000021', '9826ae10-bea6-431d-acd1-6426c50b89fa', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer22', 'Centurion2', 'trainer22@centurionfightclub.com', '+27100000022', '9826ae10-bea6-431d-acd1-6426c50b89fa', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer23', 'Centurion3', 'trainer23@centurionfightclub.com', '+27100000023', '9826ae10-bea6-431d-acd1-6426c50b89fa', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer24', 'Centurion4', 'trainer24@centurionfightclub.com', '+27100000024', '9826ae10-bea6-431d-acd1-6426c50b89fa', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer25', 'Clearwater1', 'trainer25@clearwaterfightclub.com', '+27100000025', '8d724bd2-9a5d-468b-9952-65c16155b031', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer26', 'Clearwater2', 'trainer26@clearwaterfightclub.com', '+27100000026', '8d724bd2-9a5d-468b-9952-65c16155b031', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer27', 'Clearwater3', 'trainer27@clearwaterfightclub.com', '+27100000027', '8d724bd2-9a5d-468b-9952-65c16155b031', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer28', 'Clearwater4', 'trainer28@clearwaterfightclub.com', '+27100000028', '8d724bd2-9a5d-468b-9952-65c16155b031', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer29', 'Dainfern1', 'trainer29@dainfernfightclub.com', '+27100000029', '9504499c-34a5-42b2-8dc7-11a00927c1d0', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer30', 'Dainfern2', 'trainer30@dainfernfightclub.com', '+27100000030', '9504499c-34a5-42b2-8dc7-11a00927c1d0', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00);;