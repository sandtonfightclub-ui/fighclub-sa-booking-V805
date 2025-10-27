CREATE TABLE member_attendance_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL,
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    package_type VARCHAR(100),
    attended_count INTEGER DEFAULT 0,
    booked_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);