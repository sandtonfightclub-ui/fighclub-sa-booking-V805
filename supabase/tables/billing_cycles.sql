CREATE TABLE billing_cycles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL,
    package_id UUID NOT NULL,
    initial_term_months INTEGER NOT NULL,
    initial_term_start_date DATE NOT NULL,
    initial_term_end_date DATE NOT NULL,
    current_billing_period_start DATE NOT NULL,
    current_billing_period_end DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'active',
    is_in_initial_term BOOLEAN DEFAULT true,
    auto_renewal_enabled BOOLEAN DEFAULT true,
    cancellation_date DATE,
    cancelled_by_admin_id UUID,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);