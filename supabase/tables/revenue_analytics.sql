CREATE TABLE revenue_analytics (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    report_date DATE NOT NULL,
    package_type TEXT NOT NULL,
    package_name TEXT NOT NULL,
    new_signups INTEGER DEFAULT 0,
    total_revenue DECIMAL(10,2) DEFAULT 0,
    world_champ_upgrades INTEGER DEFAULT 0,
    world_champ_revenue DECIMAL(10,2) DEFAULT 0,
    active_members INTEGER DEFAULT 0,
    cancelled_members INTEGER DEFAULT 0,
    frozen_members INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);