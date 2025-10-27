CREATE TABLE billing_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    billing_cycle_id UUID NOT NULL,
    billing_period_start DATE NOT NULL,
    billing_period_end DATE NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    billing_type VARCHAR(20) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    invoice_id UUID,
    processed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);