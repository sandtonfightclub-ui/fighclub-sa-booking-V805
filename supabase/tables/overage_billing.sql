CREATE TABLE overage_billing (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id VARCHAR(255) NOT NULL,
    billing_period_start DATE NOT NULL,
    billing_period_end DATE NOT NULL,
    package_allocation INTEGER NOT NULL,
    total_sessions_used INTEGER NOT NULL,
    overage_sessions INTEGER NOT NULL,
    overage_amount DECIMAL(10,2) NOT NULL,
    billing_status VARCHAR(50) DEFAULT 'pending' CHECK (billing_status IN ('pending',
    'billed',
    'paid',
    'failed')),
    invoice_id VARCHAR(255),
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);