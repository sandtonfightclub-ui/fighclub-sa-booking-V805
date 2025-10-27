-- Migration: add_missing_boxfit_unlimited_upfront_options
-- Created at: 1760078889

-- Add missing BoxFit Unlimited upfront options

-- 1. Add 24 months upfront for individual
INSERT INTO packages (id, name, description, price, billing_frequency, duration_months, type) VALUES 
('a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6', '24 Months Unlimited Upfront – R12600', 'Unlimited group classes individual membership - 24 months paid upfront', 12600.00, 'upfront', 24, 'normal');

-- 2. Add 3 months (quarterly) upfront for individual  
INSERT INTO packages (id, name, description, price, billing_frequency, duration_months, type) VALUES 
('b2c3d4e5-f6g7-8h9i-0j1k-l2m3n4o5p6q7', '3 Months Unlimited Upfront – R3600', 'Unlimited group classes individual membership - 3 months paid upfront', 3600.00, 'upfront', 3, 'normal');

-- 3. Add duo upfront options
-- 6 months duo upfront
INSERT INTO packages (id, name, description, price, billing_frequency, duration_months, type) VALUES 
('c3d4e5f6-g7h8-9i0j-1k2l-m3n4o5p6q7r8', '6 Months Unlimited Duo Upfront – R11200', 'Unlimited group classes for 2 people - 6 months paid upfront', 11200.00, 'upfront', 6, 'duo');

-- 12 months duo upfront  
INSERT INTO packages (id, name, description, price, billing_frequency, duration_months, type) VALUES 
('d4e5f6g7-h8i9-0j1k-2l3m-n4o5p6q7r8s9', '12 Months Unlimited Duo Upfront – R14400', 'Unlimited group classes for 2 people - 12 months paid upfront', 14400.00, 'upfront', 12, 'duo');

-- 24 months duo upfront
INSERT INTO packages (id, name, description, price, billing_frequency, duration_months, type) VALUES 
('e5f6g7h8-i9j0-1k2l-3m4n-o5p6q7r8s9t0', '24 Months Unlimited Duo Upfront – R23000', 'Unlimited group classes for 2 people - 24 months paid upfront', 23000.00, 'upfront', 24, 'duo');

-- 3 months duo upfront  
INSERT INTO packages (id, name, description, price, billing_frequency, duration_months, type) VALUES 
('f6g7h8i9-j0k1-2l3m-4n5o-p6q7r8s9t0u1', '3 Months Unlimited Duo Upfront – R6200', 'Unlimited group classes for 2 people - 3 months paid upfront', 6200.00, 'upfront', 3, 'duo');;