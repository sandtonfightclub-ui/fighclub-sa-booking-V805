CREATE TABLE invoices (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    member_id UUID REFERENCES members(id) ON DELETE CASCADE,
    package_id UUID REFERENCES packages(id),
    invoice_number TEXT UNIQUE NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    due_date DATE NOT NULL,
    invoice_type TEXT DEFAULT 'membership' CHECK (invoice_type IN ('membership',
    'world_champ_upgrade',
    'upfront')),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending',
    'paid',
    'overdue',
    'cancelled')),
    world_champ_upgrade_charge DECIMAL(10,2) DEFAULT 0,
    payfast_token_id TEXT,
    payment_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);