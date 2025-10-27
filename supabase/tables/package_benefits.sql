CREATE TABLE package_benefits (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    package_id UUID REFERENCES packages(id) ON DELETE CASCADE,
    one_on_one_sessions INTEGER DEFAULT 0,
    two_on_one_sessions INTEGER DEFAULT 0,
    group_classes INTEGER DEFAULT 0,
    yoga_class INTEGER DEFAULT 0,
    sparring INTEGER DEFAULT 0,
    run_club INTEGER DEFAULT 0,
    open_gym INTEGER DEFAULT 0,
    benefits_reset_monthly BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);