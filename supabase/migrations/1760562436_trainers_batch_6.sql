-- Migration: trainers_batch_6
-- Created at: 1760562436

INSERT INTO trainers (first_name, last_name, email, phone, club_id, specialties, hire_date, status, hourly_rate)
VALUES
('Trainer51', 'Umhlanga3', 'trainer51@umhlangafightclub.com', '+27100000051', 'ebb56675-4dc9-418f-8edf-e8d9afd13457', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer52', 'Umhlanga4', 'trainer52@umhlangafightclub.com', '+27100000052', 'ebb56675-4dc9-418f-8edf-e8d9afd13457', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer53', 'VictoryPark1', 'trainer53@victoryparkfightclub.com', '+27100000053', '423d3554-d984-4307-8ea7-314dc6cab1cf', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer54', 'VictoryPark2', 'trainer54@victoryparkfightclub.com', '+27100000054', '423d3554-d984-4307-8ea7-314dc6cab1cf', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer55', 'VictoryPark3', 'trainer55@victoryparkfightclub.com', '+27100000055', '423d3554-d984-4307-8ea7-314dc6cab1cf', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer56', 'VictoryPark4', 'trainer56@victoryparkfightclub.com', '+27100000056', '423d3554-d984-4307-8ea7-314dc6cab1cf', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00);;