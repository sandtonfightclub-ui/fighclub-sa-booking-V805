-- Migration: clear_existing_packages_and_load_real_fightclub_packages
-- Created at: 1760041373

-- Clear existing packages
DELETE FROM package_benefits;
DELETE FROM packages;

-- Insert the real Fight Club SA packages from the PDF
INSERT INTO packages (name, type, duration_months, is_upfront, price, billing_frequency, description) VALUES
-- Unlimited Classes (Individual)
('Unlimited Classes 24 Months', 'unlimited_individual', 24, false, 630.00, 'monthly', 'Unlimited group classes with 24-month commitment - best value'),
('Unlimited Classes 12 Months', 'unlimited_individual', 12, false, 860.00, 'monthly', 'Unlimited group classes with 12-month commitment'),
('Unlimited Classes 6 Months', 'unlimited_individual', 6, false, 1265.00, 'monthly', 'Unlimited group classes with 6-month commitment'),
('Unlimited Classes Monthly', 'unlimited_individual', 1, false, 1725.00, 'monthly', 'Unlimited group classes month-to-month - maximum flexibility'),
('6 Months Unlimited Upfront', 'unlimited_individual', 6, true, 6325.00, 'upfront', 'Unlimited group classes paid upfront for 6 months'),
('12 Months Unlimited Upfront', 'unlimited_individual', 12, true, 8600.00, 'upfront', 'Unlimited group classes paid upfront for 12 months'),

-- Unlimited Classes for 2 (Duo)
('Unlimited Classes for 2 (duo) 24 Months', 'unlimited_duo', 24, false, 1150.00, 'monthly', 'Unlimited group classes for 2 people with 24-month commitment'),
('Unlimited Classes for 2 (duo) 12 Months', 'unlimited_duo', 12, false, 1440.00, 'monthly', 'Unlimited group classes for 2 people with 12-month commitment'),
('Unlimited Classes for 2 (duo) 6 Months', 'unlimited_duo', 6, false, 2240.00, 'monthly', 'Unlimited group classes for 2 people with 6-month commitment'),
('Unlimited Classes for 2 (duo) Monthly', 'unlimited_duo', 1, false, 3160.00, 'monthly', 'Unlimited group classes for 2 people month-to-month'),

-- 1-on-1 Personal Training - 1 Session per Week
('1-on-1 x1 Session per week 24 months', 'personal_1on1_1x', 24, false, 1150.00, 'monthly', '1-on-1 personal training 1x per week with 24-month commitment'),
('1-on-1 x1 Session per week 12 months', 'personal_1on1_1x', 12, false, 1440.00, 'monthly', '1-on-1 personal training 1x per week with 12-month commitment'),
('1-on-1 x1 Session per week 6 months', 'personal_1on1_1x', 6, false, 2010.00, 'monthly', '1-on-1 personal training 1x per week with 6-month commitment'),
('1-on-1 x1 Session per week Monthly', 'personal_1on1_1x', 1, false, 2755.00, 'monthly', '1-on-1 personal training 1x per week month-to-month'),
('1-on-1 x1/wk Upfront 6 months', 'personal_1on1_1x', 6, true, 10500.00, 'upfront', '1-on-1 personal training 1x per week paid upfront for 6 months'),
('1-on-1 x1/wk Upfront 12 months', 'personal_1on1_1x', 12, true, 14400.00, 'upfront', '1-on-1 personal training 1x per week paid upfront for 12 months'),

-- 1-on-1 Personal Training - 2 Sessions per Week
('1-on-1 x2 Sessions per week 24 months', 'personal_1on1_2x', 24, false, 2070.00, 'monthly', '1-on-1 personal training 2x per week with 24-month commitment'),
('1-on-1 x2 Sessions per week 12 months', 'personal_1on1_2x', 12, false, 2530.00, 'monthly', '1-on-1 personal training 2x per week with 12-month commitment'),
('1-on-1 x2 Sessions per week 6 months', 'personal_1on1_2x', 6, false, 3220.00, 'monthly', '1-on-1 personal training 2x per week with 6-month commitment'),
('1-on-1 x2 Sessions per week Monthly', 'personal_1on1_2x', 1, false, 4140.00, 'monthly', '1-on-1 personal training 2x per week month-to-month'),
('1-on-1 x2 Sessions per week Upfront 6 months', 'personal_1on1_2x', 6, true, 16100.00, 'upfront', '1-on-1 personal training 2x per week paid upfront for 6 months'),
('1-on-1 x2 Sessions per week Upfront 12 months', 'personal_1on1_2x', 12, true, 24150.00, 'upfront', '1-on-1 personal training 2x per week paid upfront for 12 months'),

-- 1-on-1 Personal Training - 3 Sessions per Week
('1-on-1 x3 Sessions per week 24 months', 'personal_1on1_3x', 24, false, 3100.00, 'monthly', '1-on-1 personal training 3x per week with 24-month commitment'),
('1-on-1 x3 Sessions per week 12 months', 'personal_1on1_3x', 12, false, 3795.00, 'monthly', '1-on-1 personal training 3x per week with 12-month commitment'),
('1-on-1 x3 Sessions per week 6 months', 'personal_1on1_3x', 6, false, 4830.00, 'monthly', '1-on-1 personal training 3x per week with 6-month commitment'),
('1-on-1 x3 Sessions per week Monthly', 'personal_1on1_3x', 1, false, 6210.00, 'monthly', '1-on-1 personal training 3x per week month-to-month'),
('1-on-1 x3 Sessions per week Upfront 6 months', 'personal_1on1_3x', 6, true, 24150.00, 'upfront', '1-on-1 personal training 3x per week paid upfront for 6 months'),
('1-on-1 x3 Sessions per week Upfront 12 months', 'personal_1on1_3x', 12, true, 37950.00, 'upfront', '1-on-1 personal training 3x per week paid upfront for 12 months'),

-- 2-on-1 Personal Training (Duo) - 1 Session per Week
('2-on-1 (duo) x1 Session per week 24 months', 'personal_2on1_1x', 24, false, 1610.00, 'monthly', '2-on-1 duo personal training 1x per week with 24-month commitment'),
('2-on-1 (duo) x1 Session per week 12 months', 'personal_2on1_1x', 12, false, 1980.00, 'monthly', '2-on-1 duo personal training 1x per week with 12-month commitment'),
('2-on-1 (duo) x1 Session per week 6 months', 'personal_2on1_1x', 6, false, 2575.00, 'monthly', '2-on-1 duo personal training 1x per week with 6-month commitment'),
('2-on-1 (duo) x1 Session per week Monthly', 'personal_2on1_1x', 1, false, 3220.00, 'monthly', '2-on-1 duo personal training 1x per week month-to-month'),
('2-on-1 (duo) x1 Session per week Upfront 6 months', 'personal_2on1_1x', 6, true, 12875.00, 'upfront', '2-on-1 duo personal training 1x per week paid upfront for 6 months'),
('2-on-1 (duo) x1 Session per week Upfront 12 months', 'personal_2on1_1x', 12, true, 19800.00, 'upfront', '2-on-1 duo personal training 1x per week paid upfront for 12 months'),

-- 2-on-1 Personal Training (Duo) - 2 Sessions per Week
('2-on-1 (duo) x2 Sessions per week 24 months', 'personal_2on1_2x', 24, false, 2300.00, 'monthly', '2-on-1 duo personal training 2x per week with 24-month commitment'),
('2-on-1 (duo) x2 Sessions per week 12 months', 'personal_2on1_2x', 12, false, 3035.00, 'monthly', '2-on-1 duo personal training 2x per week with 12-month commitment'),
('2-on-1 (duo) x2 Sessions per week 6 months', 'personal_2on1_2x', 6, false, 4230.00, 'monthly', '2-on-1 duo personal training 2x per week with 6-month commitment'),
('2-on-1 (duo) x2 Sessions per week Monthly', 'personal_2on1_2x', 1, false, 5220.00, 'monthly', '2-on-1 duo personal training 2x per week month-to-month'),
('2-on-1 (duo) x2 Sessions per week Upfront 6 months', 'personal_2on1_2x', 6, true, 21150.00, 'upfront', '2-on-1 duo personal training 2x per week paid upfront for 6 months'),
('2-on-1 (duo) x2 Sessions per week Upfront 12 months', 'personal_2on1_2x', 12, true, 30035.00, 'upfront', '2-on-1 duo personal training 2x per week paid upfront for 12 months'),

-- 2-on-1 Personal Training (Duo) - 3 Sessions per Week
('2-on-1 (duo) x3 Sessions per week 24 months', 'personal_2on1_3x', 24, false, 3450.00, 'monthly', '2-on-1 duo personal training 3x per week with 24-month commitment'),
('2-on-1 (duo) x3 Sessions per week 12 months', 'personal_2on1_3x', 12, false, 4554.00, 'monthly', '2-on-1 duo personal training 3x per week with 12-month commitment'),
('2-on-1 (duo) x3 Sessions per week 6 months', 'personal_2on1_3x', 6, false, 6350.00, 'monthly', '2-on-1 duo personal training 3x per week with 6-month commitment'),
('2-on-1 (duo) x3 Sessions per week Monthly', 'personal_2on1_3x', 1, false, 8280.00, 'monthly', '2-on-1 duo personal training 3x per week month-to-month'),
('2-on-1 (duo) x3 Sessions per week Upfront 6 months', 'personal_2on1_3x', 6, true, 31750.00, 'upfront', '2-on-1 duo personal training 3x per week paid upfront for 6 months'),
('2-on-1 (duo) x3 Sessions per week Upfront 12 months', 'personal_2on1_3x', 12, true, 45540.00, 'upfront', '2-on-1 duo personal training 3x per week paid upfront for 12 months');;