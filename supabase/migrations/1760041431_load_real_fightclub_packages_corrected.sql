-- Migration: load_real_fightclub_packages_corrected
-- Created at: 1760041431

-- Clear existing packages
DELETE FROM package_benefits;
DELETE FROM packages;

-- Insert the real Fight Club SA packages from the PDF using allowed types
INSERT INTO packages (name, type, duration_months, is_upfront, price, billing_frequency, description) VALUES
-- Unlimited Classes (Individual) - use 'normal' type
('Unlimited Classes 24 Months – R630pm', 'normal', 24, false, 630.00, 'monthly', 'Unlimited group classes individual membership - 24 month commitment'),
('Unlimited Classes 12 Months – R860pm', 'normal', 12, false, 860.00, 'monthly', 'Unlimited group classes individual membership - 12 month commitment'),
('Unlimited Classes 6 Months – R1265pm', 'normal', 6, false, 1265.00, 'monthly', 'Unlimited group classes individual membership - 6 month commitment'),
('Unlimited Classes Monthly – R1725pm', 'normal', 1, false, 1725.00, 'monthly', 'Unlimited group classes individual membership - month to month'),
('6 Months Unlimited Upfront – R6325', 'normal', 6, true, 6325.00, 'upfront', 'Unlimited group classes individual membership - 6 months paid upfront'),
('12 Months Unlimited Upfront – R8600', 'normal', 12, true, 8600.00, 'upfront', 'Unlimited group classes individual membership - 12 months paid upfront'),

-- Unlimited Classes for 2 (Duo) - use 'duo' type
('Unlimited Classes for 2 (duo) 24 Months – R1150pm', 'duo', 24, false, 1150.00, 'monthly', 'Unlimited group classes for 2 people - 24 month commitment'),
('Unlimited Classes for 2 (duo) 12 Months – R1440pm', 'duo', 12, false, 1440.00, 'monthly', 'Unlimited group classes for 2 people - 12 month commitment'),
('Unlimited Classes for 2 (duo) 6 Months – R2240pm', 'duo', 6, false, 2240.00, 'monthly', 'Unlimited group classes for 2 people - 6 month commitment'),
('Unlimited Classes for 2 (duo) Monthly – R3160pm', 'duo', 1, false, 3160.00, 'monthly', 'Unlimited group classes for 2 people - month to month'),

-- 1-on-1 Personal Training - use 'premium' type
('1-on-1 x1 Session per week 24 months – R1150pm', 'premium', 24, false, 1150.00, 'monthly', 'Personal training 1-on-1, 1 session per week - 24 month commitment'),
('1-on-1 x1 Session per week 12 months – R1440pm', 'premium', 12, false, 1440.00, 'monthly', 'Personal training 1-on-1, 1 session per week - 12 month commitment'),
('1-on-1 x1 Session per week 6 months – R2010pm', 'premium', 6, false, 2010.00, 'monthly', 'Personal training 1-on-1, 1 session per week - 6 month commitment'),
('1-on-1 x1 Session per week Monthly – R2755pm', 'premium', 1, false, 2755.00, 'monthly', 'Personal training 1-on-1, 1 session per week - month to month'),
('1-on-1 x1/wk Upfront 6 months – R10500', 'premium', 6, true, 10500.00, 'upfront', 'Personal training 1-on-1, 1 session per week - 6 months paid upfront'),
('1-on-1 x1/wk Upfront 12 months – R14400', 'premium', 12, true, 14400.00, 'upfront', 'Personal training 1-on-1, 1 session per week - 12 months paid upfront'),

('1-on-1 x2 Sessions per week 24 months – R2070pm', 'premium', 24, false, 2070.00, 'monthly', 'Personal training 1-on-1, 2 sessions per week - 24 month commitment'),
('1-on-1 x2 Sessions per week 12 months – R2530pm', 'premium', 12, false, 2530.00, 'monthly', 'Personal training 1-on-1, 2 sessions per week - 12 month commitment'),
('1-on-1 x2 Sessions per week 6 months – R3220pm', 'premium', 6, false, 3220.00, 'monthly', 'Personal training 1-on-1, 2 sessions per week - 6 month commitment'),
('1-on-1 x2 Sessions per week Monthly – R4140pm', 'premium', 1, false, 4140.00, 'monthly', 'Personal training 1-on-1, 2 sessions per week - month to month'),
('1-on-1 x2 Sessions per week Upfront 6 months – R16100', 'premium', 6, true, 16100.00, 'upfront', 'Personal training 1-on-1, 2 sessions per week - 6 months paid upfront'),
('1-on-1 x2 Sessions per week Upfront 12 months – R24150', 'premium', 12, true, 24150.00, 'upfront', 'Personal training 1-on-1, 2 sessions per week - 12 months paid upfront'),

('1-on-1 x3 Sessions per week 24 months – R3100pm', 'premium', 24, false, 3100.00, 'monthly', 'Personal training 1-on-1, 3 sessions per week - 24 month commitment'),
('1-on-1 x3 Sessions per week 12 months – R3795pm', 'premium', 12, false, 3795.00, 'monthly', 'Personal training 1-on-1, 3 sessions per week - 12 month commitment'),
('1-on-1 x3 Sessions per week 6 months – R4830pm', 'premium', 6, false, 4830.00, 'monthly', 'Personal training 1-on-1, 3 sessions per week - 6 month commitment'),
('1-on-1 x3 Sessions per week Monthly – R6210pm', 'premium', 1, false, 6210.00, 'monthly', 'Personal training 1-on-1, 3 sessions per week - month to month'),
('1-on-1 x3 Sessions per week Upfront 6 months – R24150', 'premium', 6, true, 24150.00, 'upfront', 'Personal training 1-on-1, 3 sessions per week - 6 months paid upfront'),
('1-on-1 x3 Sessions per week Upfront 12 months – R37950', 'premium', 12, true, 37950.00, 'upfront', 'Personal training 1-on-1, 3 sessions per week - 12 months paid upfront'),

-- 2-on-1 Personal Training (Duo) - use 'duo' type for duo personal training
('2-on-1 (duo) x1 Session per week 24 months – R1610pm', 'duo', 24, false, 1610.00, 'monthly', 'Personal training 2-on-1 duo, 1 session per week - 24 month commitment'),
('2-on-1 (duo) x1 Session per week 12 months – R1980pm', 'duo', 12, false, 1980.00, 'monthly', 'Personal training 2-on-1 duo, 1 session per week - 12 month commitment'),
('2-on-1 (duo) x1 Session per week 6 months – R2575pm', 'duo', 6, false, 2575.00, 'monthly', 'Personal training 2-on-1 duo, 1 session per week - 6 month commitment'),
('2-on-1 (duo) x1 Session per week Monthly – R3220pm', 'duo', 1, false, 3220.00, 'monthly', 'Personal training 2-on-1 duo, 1 session per week - month to month'),
('2-on-1 (duo) x1 Session per week Upfront 6 months – R12875', 'duo', 6, true, 12875.00, 'upfront', 'Personal training 2-on-1 duo, 1 session per week - 6 months paid upfront'),
('2-on-1 (duo) x1 Session per week Upfront 12 months – R19800', 'duo', 12, true, 19800.00, 'upfront', 'Personal training 2-on-1 duo, 1 session per week - 12 months paid upfront'),

('2-on-1 (duo) x2 Sessions per week 24 months – R2300pm', 'duo', 24, false, 2300.00, 'monthly', 'Personal training 2-on-1 duo, 2 sessions per week - 24 month commitment'),
('2-on-1 (duo) x2 Sessions per week 12 months – R3035pm', 'duo', 12, false, 3035.00, 'monthly', 'Personal training 2-on-1 duo, 2 sessions per week - 12 month commitment'),
('2-on-1 (duo) x2 Sessions per week 6 months – R4230pm', 'duo', 6, false, 4230.00, 'monthly', 'Personal training 2-on-1 duo, 2 sessions per week - 6 month commitment'),
('2-on-1 (duo) x2 Sessions per week Monthly – R5220pm', 'duo', 1, false, 5220.00, 'monthly', 'Personal training 2-on-1 duo, 2 sessions per week - month to month'),
('2-on-1 (duo) x2 Sessions per week Upfront 6 months – R21150', 'duo', 6, true, 21150.00, 'upfront', 'Personal training 2-on-1 duo, 2 sessions per week - 6 months paid upfront'),
('2-on-1 (duo) x2 Sessions per week Upfront 12 months – R30035', 'duo', 12, true, 30035.00, 'upfront', 'Personal training 2-on-1 duo, 2 sessions per week - 12 months paid upfront'),

('2-on-1 (duo) x3 Sessions per week 24 months – R3450pm', 'duo', 24, false, 3450.00, 'monthly', 'Personal training 2-on-1 duo, 3 sessions per week - 24 month commitment'),
('2-on-1 (duo) x3 Sessions per week 12 months – R4554pm', 'duo', 12, false, 4554.00, 'monthly', 'Personal training 2-on-1 duo, 3 sessions per week - 12 month commitment'),
('2-on-1 (duo) x3 Sessions per week 6 months – R6350pm', 'duo', 6, false, 6350.00, 'monthly', 'Personal training 2-on-1 duo, 3 sessions per week - 6 month commitment'),
('2-on-1 (duo) x3 Sessions per week Monthly – R8280pm', 'duo', 1, false, 8280.00, 'monthly', 'Personal training 2-on-1 duo, 3 sessions per week - month to month'),
('2-on-1 (duo) x3 Sessions per week Upfront 6 months – R31750', 'duo', 6, true, 31750.00, 'upfront', 'Personal training 2-on-1 duo, 3 sessions per week - 6 months paid upfront'),
('2-on-1 (duo) x3 Sessions per week Upfront 12 months – R45540', 'duo', 12, true, 45540.00, 'upfront', 'Personal training 2-on-1 duo, 3 sessions per week - 12 months paid upfront');;