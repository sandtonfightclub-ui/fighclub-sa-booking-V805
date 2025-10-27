-- Migration: trainers_batch_2
-- Created at: 1760562371

INSERT INTO trainers (first_name, last_name, email, phone, club_id, specialties, hire_date, status, hourly_rate)
VALUES
('Trainer11', 'Boskruin3', 'trainer11@boskruinfightclub.com', '+27100000011', 'e170f3b8-ecc4-4a47-88d6-1a2576e10a2d', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer12', 'Boskruin4', 'trainer12@boskruinfightclub.com', '+27100000012', 'e170f3b8-ecc4-4a47-88d6-1a2576e10a2d', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer13', 'Boxburg1', 'trainer13@boxburgfightclub.com', '+27100000013', '36b87a3b-6767-48a2-b623-20a220588117', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer14', 'Boxburg2', 'trainer14@boxburgfightclub.com', '+27100000014', '36b87a3b-6767-48a2-b623-20a220588117', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer15', 'Boxburg3', 'trainer15@boxburgfightclub.com', '+27100000015', '36b87a3b-6767-48a2-b623-20a220588117', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer16', 'Boxburg4', 'trainer16@boxburgfightclub.com', '+27100000016', '36b87a3b-6767-48a2-b623-20a220588117', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer17', 'Bryanston1', 'trainer17@bryanstonfightclub.com', '+27100000017', '92d96a9b-93ff-4ad2-a32f-4eff5751e331', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer18', 'Bryanston2', 'trainer18@bryanstonfightclub.com', '+27100000018', '92d96a9b-93ff-4ad2-a32f-4eff5751e331', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer19', 'Bryanston3', 'trainer19@bryanstonfightclub.com', '+27100000019', '92d96a9b-93ff-4ad2-a32f-4eff5751e331', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00),
('Trainer20', 'Bryanston4', 'trainer20@bryanstonfightclub.com', '+27100000020', '92d96a9b-93ff-4ad2-a32f-4eff5751e331', ARRAY['Boxing', 'Fitness Training', 'Personal Training'], CURRENT_DATE, 'active', 350.00);;