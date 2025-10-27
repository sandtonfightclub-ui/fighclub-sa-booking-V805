CREATE TABLE attendance_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL,
    scan_timestamp TIMESTAMPTZ DEFAULT NOW(),
    qr_code_id UUID,
    status VARCHAR(50) NOT NULL,
    package_type VARCHAR(100),
    location_id UUID,
    scanned_by UUID,
    notes TEXT
);