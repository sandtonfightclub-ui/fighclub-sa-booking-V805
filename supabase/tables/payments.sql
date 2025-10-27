CREATE TABLE payments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE,
    member_id UUID REFERENCES members(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('payfast',
    'cash',
    'eft',
    'card')),
    payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending',
    'completed',
    'failed',
    'refunded')),
    payfast_payment_id TEXT,
    payfast_token_id TEXT,
    transaction_reference TEXT,
    payment_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);