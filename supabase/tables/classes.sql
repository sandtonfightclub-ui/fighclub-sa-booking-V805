CREATE TABLE classes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    class_type TEXT NOT NULL CHECK (class_type IN ('group_classes',
    'yoga_class',
    'sparring',
    'run_club',
    'open_gym')),
    duration_minutes INTEGER NOT NULL,
    max_capacity INTEGER NOT NULL,
    trainer_id UUID REFERENCES trainers(id),
    scheduled_time TIME NOT NULL,
    days_of_week TEXT[] NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);