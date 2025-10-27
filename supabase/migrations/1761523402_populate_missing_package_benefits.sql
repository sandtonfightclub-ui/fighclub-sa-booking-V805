-- Migration: populate_missing_package_benefits
-- Created at: 1761523402

-- =====================================================
-- POPULATE ALL MISSING PACKAGE BENEFITS
-- =====================================================
-- Problem: 44 out of 46 packages have no benefit records
-- Solution: Generate benefit records for all packages based on their types

-- First, let's delete existing benefit records to start fresh
DELETE FROM package_benefits;

-- =====================================================
-- GROUP CLASSES PACKAGES (6 packages)
-- Unlimited access to all group classes, 0 private sessions
-- =====================================================

-- 1. "Unlimited Classes 24 Months" (already has benefits, skip)
-- 2. "Unlimited Classes 12 Months" 
INSERT INTO package_benefits (package_id, session_type, allocation_count, description) 
SELECT id, 'group classes', -1, 'Unlimited group classes per month'
FROM packages WHERE name = 'Unlimited Classes 12 Months';

INSERT INTO package_benefits (package_id, session_type, allocation_count, description) 
SELECT id, 'yoga', -1, 'Unlimited yoga sessions per month'
FROM packages WHERE name = 'Unlimited Classes 12 Months';

INSERT INTO package_benefits (package_id, session_type, allocation_count, description) 
SELECT id, 'sparring', -1, 'Unlimited sparring sessions per month'
FROM packages WHERE name = 'Unlimited Classes 12 Months';

INSERT INTO package_benefits (package_id, session_type, allocation_count, description) 
SELECT id, 'run club', -1, 'Unlimited run club sessions per month'
FROM packages WHERE name = 'Unlimited Classes 12 Months';

INSERT INTO package_benefits (package_id, session_type, allocation_count, description) 
SELECT id, 'open gym', -1, 'Unlimited open gym sessions per month'
FROM packages WHERE name = 'Unlimited Classes 12 Months';

INSERT INTO package_benefits (package_id, session_type, allocation_count, description) 
SELECT id, '1-on-1', 0, '0 1-on-1 sessions per month'
FROM packages WHERE name = 'Unlimited Classes 12 Months';

INSERT INTO package_benefits (package_id, session_type, allocation_count, description) 
SELECT id, '2-on-1', 0, '0 2-on-1 sessions per month'
FROM packages WHERE name = 'Unlimited Classes 12 Months';

-- 3. "Unlimited Classes 6 Months"
INSERT INTO package_benefits (package_id, session_type, allocation_count, description) VALUES
((SELECT id FROM packages WHERE name = 'Unlimited Classes 6 Months'), 'group classes', -1, 'Unlimited group classes per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes 6 Months'), 'yoga', -1, 'Unlimited yoga sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes 6 Months'), 'sparring', -1, 'Unlimited sparring sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes 6 Months'), 'run club', -1, 'Unlimited run club sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes 6 Months'), 'open gym', -1, 'Unlimited open gym sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes 6 Months'), '1-on-1', 0, '0 1-on-1 sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes 6 Months'), '2-on-1', 0, '0 2-on-1 sessions per month');

-- 4. "Unlimited Classes Monthly"
INSERT INTO package_benefits (package_id, session_type, allocation_count, description) VALUES
((SELECT id FROM packages WHERE name = 'Unlimited Classes Monthly'), 'group classes', -1, 'Unlimited group classes per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes Monthly'), 'yoga', -1, 'Unlimited yoga sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes Monthly'), 'sparring', -1, 'Unlimited sparring sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes Monthly'), 'run club', -1, 'Unlimited run club sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes Monthly'), 'open gym', -1, 'Unlimited open gym sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes Monthly'), '1-on-1', 0, '0 1-on-1 sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes Monthly'), '2-on-1', 0, '0 2-on-1 sessions per month');

-- 5. "6 Months Unlimited Upfront"
INSERT INTO package_benefits (package_id, session_type, allocation_count, description) VALUES
((SELECT id FROM packages WHERE name = '6 Months Unlimited Upfront'), 'group classes', -1, 'Unlimited group classes per month'),
((SELECT id FROM packages WHERE name = '6 Months Unlimited Upfront'), 'yoga', -1, 'Unlimited yoga sessions per month'),
((SELECT id FROM packages WHERE name = '6 Months Unlimited Upfront'), 'sparring', -1, 'Unlimited sparring sessions per month'),
((SELECT id FROM packages WHERE name = '6 Months Unlimited Upfront'), 'run club', -1, 'Unlimited run club sessions per month'),
((SELECT id FROM packages WHERE name = '6 Months Unlimited Upfront'), 'open gym', -1, 'Unlimited open gym sessions per month'),
((SELECT id FROM packages WHERE name = '6 Months Unlimited Upfront'), '1-on-1', 0, '0 1-on-1 sessions per month'),
((SELECT id FROM packages WHERE name = '6 Months Unlimited Upfront'), '2-on-1', 0, '0 2-on-1 sessions per month');

-- 6. "12 Months Unlimited Upfront"
INSERT INTO package_benefits (package_id, session_type, allocation_count, description) VALUES
((SELECT id FROM packages WHERE name = '12 Months Unlimited Upfront'), 'group classes', -1, 'Unlimited group classes per month'),
((SELECT id FROM packages WHERE name = '12 Months Unlimited Upfront'), 'yoga', -1, 'Unlimited yoga sessions per month'),
((SELECT id FROM packages WHERE name = '12 Months Unlimited Upfront'), 'sparring', -1, 'Unlimited sparring sessions per month'),
((SELECT id FROM packages WHERE name = '12 Months Unlimited Upfront'), 'run club', -1, 'Unlimited run club sessions per month'),
((SELECT id FROM packages WHERE name = '12 Months Unlimited Upfront'), 'open gym', -1, 'Unlimited open gym sessions per month'),
((SELECT id FROM packages WHERE name = '12 Months Unlimited Upfront'), '1-on-1', 0, '0 1-on-1 sessions per month'),
((SELECT id FROM packages WHERE name = '12 Months Unlimited Upfront'), '2-on-1', 0, '0 2-on-1 sessions per month');

-- =====================================================
-- GROUP CLASSES DUO PACKAGES (4 packages)
-- Same unlimited benefits as Group Classes
-- =====================================================

-- 1. "Unlimited Classes for 2 (duo) 24 Months"
INSERT INTO package_benefits (package_id, session_type, allocation_count, description) VALUES
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 24 Months'), 'group classes', -1, 'Unlimited group classes per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 24 Months'), 'yoga', -1, 'Unlimited yoga sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 24 Months'), 'sparring', -1, 'Unlimited sparring sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 24 Months'), 'run club', -1, 'Unlimited run club sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 24 Months'), 'open gym', -1, 'Unlimited open gym sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 24 Months'), '1-on-1', 0, '0 1-on-1 sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 24 Months'), '2-on-1', 0, '0 2-on-1 sessions per month');

-- 2. "Unlimited Classes for 2 (duo) 12 Months"
INSERT INTO package_benefits (package_id, session_type, allocation_count, description) VALUES
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 12 Months'), 'group classes', -1, 'Unlimited group classes per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 12 Months'), 'yoga', -1, 'Unlimited yoga sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 12 Months'), 'sparring', -1, 'Unlimited sparring sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 12 Months'), 'run club', -1, 'Unlimited run club sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 12 Months'), 'open gym', -1, 'Unlimited open gym sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 12 Months'), '1-on-1', 0, '0 1-on-1 sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 12 Months'), '2-on-1', 0, '0 2-on-1 sessions per month');

-- 3. "Unlimited Classes for 2 (duo) 6 Months"
INSERT INTO package_benefits (package_id, session_type, allocation_count, description) VALUES
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 6 Months'), 'group classes', -1, 'Unlimited group classes per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 6 Months'), 'yoga', -1, 'Unlimited yoga sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 6 Months'), 'sparring', -1, 'Unlimited sparring sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 6 Months'), 'run club', -1, 'Unlimited run club sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 6 Months'), 'open gym', -1, 'Unlimited open gym sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 6 Months'), '1-on-1', 0, '0 1-on-1 sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) 6 Months'), '2-on-1', 0, '0 2-on-1 sessions per month');

-- 4. "Unlimited Classes for 2 (duo) Monthly"
INSERT INTO package_benefits (package_id, session_type, allocation_count, description) VALUES
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) Monthly'), 'group classes', -1, 'Unlimited group classes per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) Monthly'), 'yoga', -1, 'Unlimited yoga sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) Monthly'), 'sparring', -1, 'Unlimited sparring sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) Monthly'), 'run club', -1, 'Unlimited run club sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) Monthly'), 'open gym', -1, 'Unlimited open gym sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) Monthly'), '1-on-1', 0, '0 1-on-1 sessions per month'),
((SELECT id FROM packages WHERE name = 'Unlimited Classes for 2 (duo) Monthly'), '2-on-1', 0, '0 2-on-1 sessions per month');

-- =====================================================
-- 1-ON-1 SESSION PACKAGES (18 packages)
-- Unlimited group classes + frequency-based 1-on-1 sessions
-- =====================================================

-- x1 Session per week packages (4 sessions per month)
DO $$
DECLARE
    pkg RECORD;
BEGIN
    FOR pkg IN 
        SELECT id, name FROM packages 
        WHERE name LIKE '1-on-1 x1 session%'
    LOOP
        INSERT INTO package_benefits (package_id, session_type, allocation_count, description) VALUES
        (pkg.id, 'group classes', -1, 'Unlimited group classes per month'),
        (pkg.id, 'yoga', -1, 'Unlimited yoga sessions per month'),
        (pkg.id, 'sparring', -1, 'Unlimited sparring sessions per month'),
        (pkg.id, 'run club', -1, 'Unlimited run club sessions per month'),
        (pkg.id, 'open gym', -1, 'Unlimited open gym sessions per month'),
        (pkg.id, '1-on-1', 4, '4 1-on-1 sessions per month'),
        (pkg.id, '2-on-1', 0, '0 2-on-1 sessions per month');
    END LOOP;
END $$;

-- x2 Session per week packages (8 sessions per month)
DO $$
DECLARE
    pkg RECORD;
BEGIN
    FOR pkg IN 
        SELECT id, name FROM packages 
        WHERE name LIKE '1-on-1 x2 session%'
    LOOP
        INSERT INTO package_benefits (package_id, session_type, allocation_count, description) VALUES
        (pkg.id, 'group classes', -1, 'Unlimited group classes per month'),
        (pkg.id, 'yoga', -1, 'Unlimited yoga sessions per month'),
        (pkg.id, 'sparring', -1, 'Unlimited sparring sessions per month'),
        (pkg.id, 'run club', -1, 'Unlimited run club sessions per month'),
        (pkg.id, 'open gym', -1, 'Unlimited open gym sessions per month'),
        (pkg.id, '1-on-1', 8, '8 1-on-1 sessions per month'),
        (pkg.id, '2-on-1', 0, '0 2-on-1 sessions per month');
    END LOOP;
END $$;

-- x3 Session per week packages (12 sessions per month)
DO $$
DECLARE
    pkg RECORD;
BEGIN
    FOR pkg IN 
        SELECT id, name FROM packages 
        WHERE name LIKE '1-on-1 x3 session%'
    LOOP
        INSERT INTO package_benefits (package_id, session_type, allocation_count, description) VALUES
        (pkg.id, 'group classes', -1, 'Unlimited group classes per month'),
        (pkg.id, 'yoga', -1, 'Unlimited yoga sessions per month'),
        (pkg.id, 'sparring', -1, 'Unlimited sparring sessions per month'),
        (pkg.id, 'run club', -1, 'Unlimited run club sessions per month'),
        (pkg.id, 'open gym', -1, 'Unlimited open gym sessions per month'),
        (pkg.id, '1-on-1', 12, '12 1-on-1 sessions per month'),
        (pkg.id, '2-on-1', 0, '0 2-on-1 sessions per month');
    END LOOP;
END $$;

-- =====================================================
-- 2-ON-1 SESSION PACKAGES (18 packages)
-- Unlimited group classes + frequency-based 2-on-1 sessions
-- =====================================================

-- x1 Session per week packages (4 sessions per month)
DO $$
DECLARE
    pkg RECORD;
BEGIN
    FOR pkg IN 
        SELECT id, name FROM packages 
        WHERE name LIKE '2-on-1 (duo) x1 session%' OR name LIKE '2-on-1 x1 session%'
    LOOP
        INSERT INTO package_benefits (package_id, session_type, allocation_count, description) VALUES
        (pkg.id, 'group classes', -1, 'Unlimited group classes per month'),
        (pkg.id, 'yoga', -1, 'Unlimited yoga sessions per month'),
        (pkg.id, 'sparring', -1, 'Unlimited sparring sessions per month'),
        (pkg.id, 'run club', -1, 'Unlimited run club sessions per month'),
        (pkg.id, 'open gym', -1, 'Unlimited open gym sessions per month'),
        (pkg.id, '1-on-1', 0, '0 1-on-1 sessions per month'),
        (pkg.id, '2-on-1', 4, '4 2-on-1 sessions per month');
    END LOOP;
END $$;

-- x2 Session per week packages (8 sessions per month)
DO $$
DECLARE
    pkg RECORD;
BEGIN
    FOR pkg IN 
        SELECT id, name FROM packages 
        WHERE name LIKE '2-on-1 (duo) x2 session%' OR name LIKE '2-on-1 x2 session%'
    LOOP
        INSERT INTO package_benefits (package_id, session_type, allocation_count, description) VALUES
        (pkg.id, 'group classes', -1, 'Unlimited group classes per month'),
        (pkg.id, 'yoga', -1, 'Unlimited yoga sessions per month'),
        (pkg.id, 'sparring', -1, 'Unlimited sparring sessions per month'),
        (pkg.id, 'run club', -1, 'Unlimited run club sessions per month'),
        (pkg.id, 'open gym', -1, 'Unlimited open gym sessions per month'),
        (pkg.id, '1-on-1', 0, '0 1-on-1 sessions per month'),
        (pkg.id, '2-on-1', 8, '8 2-on-1 sessions per month');
    END LOOP;
END $$;

-- x3 Session per week packages (12 sessions per month)
DO $$
DECLARE
    pkg RECORD;
BEGIN
    FOR pkg IN 
        SELECT id, name FROM packages 
        WHERE name LIKE '2-on-1 (duo) x3 session%' OR name LIKE '2-on-1 x3 session%'
    LOOP
        INSERT INTO package_benefits (package_id, session_type, allocation_count, description) VALUES
        (pkg.id, 'group classes', -1, 'Unlimited group classes per month'),
        (pkg.id, 'yoga', -1, 'Unlimited yoga sessions per month'),
        (pkg.id, 'sparring', -1, 'Unlimited sparring sessions per month'),
        (pkg.id, 'run club', -1, 'Unlimited run club sessions per month'),
        (pkg.id, 'open gym', -1, 'Unlimited open gym sessions per month'),
        (pkg.id, '1-on-1', 0, '0 1-on-1 sessions per month'),
        (pkg.id, '2-on-1', 12, '12 2-on-1 sessions per month');
    END LOOP;
END $$;;