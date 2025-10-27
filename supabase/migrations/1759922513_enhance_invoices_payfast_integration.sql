-- Migration: enhance_invoices_payfast_integration
-- Created at: 1759922513

-- Enhanced invoice payment tracking with PayFast tokenization support
ALTER TABLE public.invoices 
ADD COLUMN IF NOT EXISTS payment_method TEXT CHECK (payment_method IN ('cash', 'payfast')) DEFAULT 'cash',
ADD COLUMN IF NOT EXISTS expected_payment_date DATE,
ADD COLUMN IF NOT EXISTS payfast_token VARCHAR(255),
ADD COLUMN IF NOT EXISTS payfast_payment_url TEXT,
ADD COLUMN IF NOT EXISTS notification_sent BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS overdue_notification_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_notification_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS payment_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS next_retry_date DATE;

-- Create index for payment method queries
CREATE INDEX IF NOT EXISTS idx_invoices_payment_method ON public.invoices(payment_method);
CREATE INDEX IF NOT EXISTS idx_invoices_expected_payment_date ON public.invoices(expected_payment_date);
CREATE INDEX IF NOT EXISTS idx_invoices_notification_sent ON public.invoices(notification_sent);

-- Update existing invoices to have default payment method
UPDATE public.invoices SET payment_method = 'cash' WHERE payment_method IS NULL;;