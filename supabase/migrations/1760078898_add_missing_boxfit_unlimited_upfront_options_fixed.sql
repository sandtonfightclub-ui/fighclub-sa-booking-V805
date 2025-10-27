-- Migration: add_missing_boxfit_unlimited_upfront_options_fixed
-- Created at: 1760078898

-- Add missing BoxFit Unlimited upfront options with proper UUIDs

-- 1. Add 24 months upfront for individual
INSERT INTO packages (id, name, description, price, billing_frequency, duration_months, type) VALUES 
(gen_random_uuid(), '24 Months Unlimited Upfront – R12600', 'Unlimited group classes individual membership - 24 months paid upfront', 12600.00, 'upfront', 24, 'normal');

-- 2. Add 3 months (quarterly) upfront for individual  
INSERT INTO packages (id, name, description, price, billing_frequency, duration_months, type) VALUES 
(gen_random_uuid(), '3 Months Unlimited Upfront – R3600', 'Unlimited group classes individual membership - 3 months paid upfront', 3600.00, 'upfront', 3, 'normal');

-- 3. Add duo upfront options
-- 6 months duo upfront
INSERT INTO packages (id, name, description, price, billing_frequency, duration_months, type) VALUES 
(gen_random_uuid(), '6 Months Unlimited Duo Upfront – R11200', 'Unlimited group classes for 2 people - 6 months paid upfront', 11200.00, 'upfront', 6, 'duo');

-- 12 months duo upfront  
INSERT INTO packages (id, name, description, price, billing_frequency, duration_months, type) VALUES 
(gen_random_uuid(), '12 Months Unlimited Duo Upfront – R14400', 'Unlimited group classes for 2 people - 12 months paid upfront', 14400.00, 'upfront', 12, 'duo');

-- 24 months duo upfront
INSERT INTO packages (id, name, description, price, billing_frequency, duration_months, type) VALUES 
(gen_random_uuid(), '24 Months Unlimited Duo Upfront – R23000', 'Unlimited group classes for 2 people - 24 months paid upfront', 23000.00, 'upfront', 24, 'duo');

-- 3 months duo upfront  
INSERT INTO packages (id, name, description, price, billing_frequency, duration_months, type) VALUES 
(gen_random_uuid(), '3 Months Unlimited Duo Upfront – R6200', 'Unlimited group classes for 2 people - 3 months paid upfront', 6200.00, 'upfront', 3, 'duo');;