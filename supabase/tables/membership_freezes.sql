CREATE TABLE membership_freezes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    member_id UUID REFERENCES members(id) ON DELETE CASCADE,
    freeze_start_date DATE NOT NULL,
    freeze_end_date DATE NOT NULL,
    days_frozen INTEGER NOT NULL,
    reason TEXT,
    status TEXT DEFAULT 'active' CHECK (status IN ('active',
    'completed',
    'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);