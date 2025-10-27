CREATE TABLE daily_qr_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL,
    qr_code_data TEXT NOT NULL,
    qr_format VARCHAR(50) DEFAULT 'qr_code',
    valid_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true
);