CREATE TABLE dependants (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    member_id UUID REFERENCES members(id) ON DELETE CASCADE,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    date_of_birth DATE NOT NULL,
    id_number TEXT,
    passport_number TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);