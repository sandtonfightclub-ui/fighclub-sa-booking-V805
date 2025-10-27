-- Migration: add_payment_method_tracking
-- Created at: 1759921412

-- Add payment method tracking fields to invoices table
ALTER TABLE invoices 
ADD COLUMN payment_method VARCHAR(20) DEFAULT 'cash' CHECK (payment_method IN ('cash', 'payfast')),
ADD COLUMN expected_payment_date DATE,
ADD COLUMN payment_notification_sent BOOLEAN DEFAULT false,
ADD COLUMN overdue_notification_count INTEGER DEFAULT 0,
ADD COLUMN last_notification_date TIMESTAMP;;