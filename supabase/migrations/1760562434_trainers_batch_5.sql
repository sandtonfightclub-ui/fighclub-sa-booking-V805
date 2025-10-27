-- Migration: trainers_batch_5
-- Created at: 1760562434

INSERT INTO trainers (first_name, last_name, email, phone, club_id, specialties, hire_date, status, hourly_rate)
VALUES
('Trainer41', 'Midrand1', 'trainer41@midrandfightclub.com', '+27100000041', '4b710a9e-1c37-4098-afd5-2face4b00e09', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer42', 'Midrand2', 'trainer42@midrandfightclub.com', '+27100000042', '4b710a9e-1c37-4098-afd5-2face4b00e09', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer43', 'Midrand3', 'trainer43@midrandfightclub.com', '+27100000043', '4b710a9e-1c37-4098-afd5-2face4b00e09', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer44', 'Midrand4', 'trainer44@midrandfightclub.com', '+27100000044', '4b710a9e-1c37-4098-afd5-2face4b00e09', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer45', 'Morningside1', 'trainer45@morningsidefightclub.com', '+27100000045', '60d81a5a-86c1-4903-80bf-f15ff1878747', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer46', 'Morningside2', 'trainer46@morningsidefightclub.com', '+27100000046', '60d81a5a-86c1-4903-80bf-f15ff1878747', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer47', 'Morningside3', 'trainer47@morningsidefightclub.com', '+27100000047', '60d81a5a-86c1-4903-80bf-f15ff1878747', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer48', 'Morningside4', 'trainer48@morningsidefightclub.com', '+27100000048', '60d81a5a-86c1-4903-80bf-f15ff1878747', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer49', 'Umhlanga1', 'trainer49@umhlangafightclub.com', '+27100000049', 'ebb56675-4dc9-418f-8edf-e8d9afd13457', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer50', 'Umhlanga2', 'trainer50@umhlangafightclub.com', '+27100000050', 'ebb56675-4dc9-418f-8edf-e8d9afd13457', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00);;