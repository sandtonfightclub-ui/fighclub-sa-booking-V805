-- Migration: trainers_batch_4
-- Created at: 1760562409

INSERT INTO trainers (first_name, last_name, email, phone, club_id, specialties, hire_date, status, hourly_rate)
VALUES
('Trainer31', 'Dainfern3', 'trainer31@dainfernfightclub.com', '+27100000031', '9504499c-34a5-42b2-8dc7-11a00927c1d0', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer32', 'Dainfern4', 'trainer32@dainfernfightclub.com', '+27100000032', '9504499c-34a5-42b2-8dc7-11a00927c1d0', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer33', 'Kyalami1', 'trainer33@kyalamifightclub.com', '+27100000033', 'c48ac82f-77f2-4737-9aa2-3748a8c3c48a', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer34', 'Kyalami2', 'trainer34@kyalamifightclub.com', '+27100000034', 'c48ac82f-77f2-4737-9aa2-3748a8c3c48a', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer35', 'Kyalami3', 'trainer35@kyalamifightclub.com', '+27100000035', 'c48ac82f-77f2-4737-9aa2-3748a8c3c48a', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer36', 'Kyalami4', 'trainer36@kyalamifightclub.com', '+27100000036', 'c48ac82f-77f2-4737-9aa2-3748a8c3c48a', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer37', 'Menlyn1', 'trainer37@menlynfightclub.com', '+27100000037', '96f5d8d8-1bac-41fc-a870-bd2bcaff3250', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer38', 'Menlyn2', 'trainer38@menlynfightclub.com', '+27100000038', '96f5d8d8-1bac-41fc-a870-bd2bcaff3250', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer39', 'Menlyn3', 'trainer39@menlynfightclub.com', '+27100000039', '96f5d8d8-1bac-41fc-a870-bd2bcaff3250', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer40', 'Menlyn4', 'trainer40@menlynfightclub.com', '+27100000040', '96f5d8d8-1bac-41fc-a870-bd2bcaff3250', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00);;