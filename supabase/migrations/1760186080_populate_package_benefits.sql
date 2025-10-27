-- Populate package_benefits for all existing packages
-- This migration adds benefit allocations for each package type

-- Clear existing benefits (if any)
TRUNCATE package_benefits;

-- Insert benefits for Unlimited Classes packages (normal type)
INSERT INTO package_benefits (package_id, one_on_one_sessions, two_on_one_sessions, group_classes, yoga_class, sparring, run_club, open_gym, benefits_reset_monthly)
SELECT 
  id as package_id,
  0 as one_on_one_sessions,
  0 as two_on_one_sessions,
  999 as group_classes,  -- Unlimited
  999 as yoga_class,     -- Unlimited
  999 as sparring,       -- Unlimited
  999 as run_club,       -- Unlimited
  999 as open_gym,       -- Unlimited
  true as benefits_reset_monthly
FROM packages
WHERE type = 'normal';

-- Insert benefits for Duo Unlimited Classes packages
INSERT INTO package_benefits (package_id, one_on_one_sessions, two_on_one_sessions, group_classes, yoga_class, sparring, run_club, open_gym, benefits_reset_monthly)
SELECT 
  id as package_id,
  0 as one_on_one_sessions,
  0 as two_on_one_sessions,
  999 as group_classes,  -- Unlimited
  999 as yoga_class,     -- Unlimited
  999 as sparring,       -- Unlimited
  999 as run_club,       -- Unlimited
  999 as open_gym,       -- Unlimited
  true as benefits_reset_monthly
FROM packages
WHERE type = 'duo' AND name LIKE '%Unlimited Classes%';

-- Insert benefits for 1-on-1 x1 Session per week packages
INSERT INTO package_benefits (package_id, one_on_one_sessions, two_on_one_sessions, group_classes, yoga_class, sparring, run_club, open_gym, benefits_reset_monthly)
SELECT 
  id as package_id,
  4 as one_on_one_sessions,  -- 1 per week = 4 per month
  0 as two_on_one_sessions,
  999 as group_classes,
  999 as yoga_class,
  999 as sparring,
  999 as run_club,
  999 as open_gym,
  true as benefits_reset_monthly
FROM packages
WHERE type = 'premium' AND name LIKE '%1-on-1 x1%';

-- Insert benefits for 1-on-1 x2 Sessions per week packages
INSERT INTO package_benefits (package_id, one_on_one_sessions, two_on_one_sessions, group_classes, yoga_class, sparring, run_club, open_gym, benefits_reset_monthly)
SELECT 
  id as package_id,
  8 as one_on_one_sessions,  -- 2 per week = 8 per month
  0 as two_on_one_sessions,
  999 as group_classes,
  999 as yoga_class,
  999 as sparring,
  999 as run_club,
  999 as open_gym,
  true as benefits_reset_monthly
FROM packages
WHERE type = 'premium' AND name LIKE '%1-on-1 x2%';

-- Insert benefits for 1-on-1 x3 Sessions per week packages
INSERT INTO package_benefits (package_id, one_on_one_sessions, two_on_one_sessions, group_classes, yoga_class, sparring, run_club, open_gym, benefits_reset_monthly)
SELECT 
  id as package_id,
  12 as one_on_one_sessions,  -- 3 per week = 12 per month
  0 as two_on_one_sessions,
  999 as group_classes,
  999 as yoga_class,
  999 as sparring,
  999 as run_club,
  999 as open_gym,
  true as benefits_reset_monthly
FROM packages
WHERE type = 'premium' AND name LIKE '%1-on-1 x3%';

-- Insert benefits for 2-on-1 (duo) x1 Session per week packages
INSERT INTO package_benefits (package_id, one_on_one_sessions, two_on_one_sessions, group_classes, yoga_class, sparring, run_club, open_gym, benefits_reset_monthly)
SELECT 
  id as package_id,
  0 as one_on_one_sessions,
  4 as two_on_one_sessions,  -- 1 per week = 4 per month
  999 as group_classes,
  999 as yoga_class,
  999 as sparring,
  999 as run_club,
  999 as open_gym,
  true as benefits_reset_monthly
FROM packages
WHERE type = 'duo' AND name LIKE '%2-on-1%x1%';

-- Insert benefits for 2-on-1 (duo) x2 Sessions per week packages
INSERT INTO package_benefits (package_id, one_on_one_sessions, two_on_one_sessions, group_classes, yoga_class, sparring, run_club, open_gym, benefits_reset_monthly)
SELECT 
  id as package_id,
  0 as one_on_one_sessions,
  8 as two_on_one_sessions,  -- 2 per week = 8 per month
  999 as group_classes,
  999 as yoga_class,
  999 as sparring,
  999 as run_club,
  999 as open_gym,
  true as benefits_reset_monthly
FROM packages
WHERE type = 'duo' AND name LIKE '%2-on-1%x2%';

-- Insert benefits for 2-on-1 (duo) x3 Sessions per week packages
INSERT INTO package_benefits (package_id, one_on_one_sessions, two_on_one_sessions, group_classes, yoga_class, sparring, run_club, open_gym, benefits_reset_monthly)
SELECT 
  id as package_id,
  0 as one_on_one_sessions,
  12 as two_on_one_sessions,  -- 3 per week = 12 per month
  999 as group_classes,
  999 as yoga_class,
  999 as sparring,
  999 as run_club,
  999 as open_gym,
  true as benefits_reset_monthly
FROM packages
WHERE type = 'duo' AND name LIKE '%2-on-1%x3%';
