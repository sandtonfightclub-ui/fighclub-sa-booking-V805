CREATE TABLE packages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('normal',
    'duo')),
    duration_months INTEGER NOT NULL,
    is_upfront BOOLEAN DEFAULT FALSE,
    price DECIMAL(10,2) NOT NULL,
    billing_frequency TEXT NOT NULL CHECK (billing_frequency IN ('monthly',
    'upfront')),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);