CREATE TABLE member_benefit_allocations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    member_id UUID REFERENCES members(id) ON DELETE CASCADE,
    package_id UUID REFERENCES packages(id),
    one_on_one_remaining INTEGER DEFAULT 0,
    two_on_one_remaining INTEGER DEFAULT 0,
    group_classes_remaining INTEGER DEFAULT 0,
    yoga_class_remaining INTEGER DEFAULT 0,
    sparring_remaining INTEGER DEFAULT 0,
    run_club_remaining INTEGER DEFAULT 0,
    open_gym_remaining INTEGER DEFAULT 0,
    last_reset_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);