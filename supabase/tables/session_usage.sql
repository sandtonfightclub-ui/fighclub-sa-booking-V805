CREATE TABLE session_usage (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    member_id UUID REFERENCES members(id) ON DELETE CASCADE,
    session_type TEXT NOT NULL CHECK (session_type IN ('one_on_one',
    'two_on_one',
    'group_classes',
    'yoga_class',
    'sparring',
    'run_club',
    'open_gym')),
    session_date DATE NOT NULL,
    was_allocated BOOLEAN DEFAULT TRUE,
    charge_amount DECIMAL(10,2) DEFAULT 0,
    invoice_id UUID REFERENCES invoices(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);