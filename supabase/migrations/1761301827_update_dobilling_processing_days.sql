-- Migration: update_dobilling_processing_days
-- Created at: 1761301827


-- Update DoBilling processing days constraint to support 1, 5, 15, 25, 28
-- Also add payment_method_type to invoices table

-- 1. Drop old constraint and add new one for processing days
ALTER TABLE dobilling_payment_methods 
DROP CONSTRAINT IF EXISTS check_debit_day;

ALTER TABLE dobilling_payment_methods
ADD CONSTRAINT check_debit_day CHECK (preferred_debit_day IN (1, 5, 15, 25, 28));

-- 2. Add payment_method_type to invoices table to track DoB vs PayFast
ALTER TABLE invoices 
ADD COLUMN IF NOT EXISTS payment_method_type TEXT CHECK (payment_method_type IN ('payfast', 'dobilling', 'manual'));

-- 3. Add dobilling_transaction_id to invoices for linking
ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS dobilling_transaction_id UUID REFERENCES dobilling_transactions(id);

-- 4. Create index for faster invoice lookups
CREATE INDEX IF NOT EXISTS idx_invoices_member_status ON invoices(member_id, status);
CREATE INDEX IF NOT EXISTS idx_invoices_payment_method ON invoices(payment_method_type);
CREATE INDEX IF NOT EXISTS idx_dobilling_transactions_invoice ON dobilling_transactions(invoice_id);

-- 5. Add batch_name to dobilling_batches for better tracking
ALTER TABLE dobilling_batches
ADD COLUMN IF NOT EXISTS batch_name TEXT;

-- 6. Create invoice_line_items table for detailed invoice tracking
CREATE TABLE IF NOT EXISTS invoice_line_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  unit_price NUMERIC(10,2) NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoice_line_items_invoice ON invoice_line_items(invoice_id);

COMMENT ON TABLE invoice_line_items IS 'Detailed line items for invoices including package fees, overcharges, and penalties';
;