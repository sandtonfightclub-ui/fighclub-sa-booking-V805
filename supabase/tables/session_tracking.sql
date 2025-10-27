CREATE TABLE session_tracking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id VARCHAR(255) NOT NULL,
    session_id UUID NOT NULL,
    booking_id UUID NOT NULL,
    check_in_time TIMESTAMP WITH TIME ZONE,
    check_out_time TIMESTAMP WITH TIME ZONE,
    attendance_status VARCHAR(50) DEFAULT 'booked' CHECK (attendance_status IN ('booked',
    'attended',
    'no_show',
    'late_cancel')),
    coach_notes TEXT,
    member_feedback TEXT,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);