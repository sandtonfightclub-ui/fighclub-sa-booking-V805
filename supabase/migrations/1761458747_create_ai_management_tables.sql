-- Migration: create_ai_management_tables
-- Created at: 1761458747

-- AI Monitoring Logs: Track website performance and errors
CREATE TABLE IF NOT EXISTS ai_monitoring_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    log_type TEXT NOT NULL CHECK (log_type IN ('performance', 'security', 'error', 'backup', 'optimization')),
    severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),
    metric_name TEXT NOT NULL,
    metric_value NUMERIC,
    description TEXT,
    metadata JSONB,
    resolved BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- AI Financial Metrics: PayFast analytics and predictions
CREATE TABLE IF NOT EXISTS ai_financial_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    metric_type TEXT NOT NULL CHECK (metric_type IN ('revenue', 'payment_pattern', 'prediction', 'unpaid', 'trend')),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    metric_data JSONB NOT NULL,
    insights TEXT,
    recommendations TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- AI Decisions: Log all automated decisions and actions
CREATE TABLE IF NOT EXISTS ai_decisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    decision_type TEXT NOT NULL CHECK (decision_type IN ('website_optimization', 'security_action', 'financial_followup', 'alert', 'scheduled_task')),
    trigger_event TEXT NOT NULL,
    decision_logic TEXT NOT NULL,
    action_taken TEXT,
    outcome TEXT,
    manual_override BOOLEAN DEFAULT false,
    override_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    executed_at TIMESTAMPTZ
);

-- AI Settings: Configuration and thresholds
CREATE TABLE IF NOT EXISTS ai_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_category TEXT NOT NULL CHECK (setting_category IN ('performance', 'security', 'financial', 'notifications', 'automation')),
    setting_key TEXT NOT NULL UNIQUE,
    setting_value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by UUID REFERENCES staff_users(id)
);

-- AI Alerts: Notification and escalation tracking
CREATE TABLE IF NOT EXISTS ai_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_type TEXT NOT NULL CHECK (alert_type IN ('performance_degradation', 'security_threat', 'payment_overdue', 'system_error', 'optimization_suggestion')),
    severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    related_log_id UUID REFERENCES ai_monitoring_logs(id),
    related_decision_id UUID REFERENCES ai_decisions(id),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'acknowledged', 'resolved', 'escalated')),
    assigned_to UUID REFERENCES staff_users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    acknowledged_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_monitoring_logs_type_severity ON ai_monitoring_logs(log_type, severity, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_monitoring_logs_resolved ON ai_monitoring_logs(resolved, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_financial_metrics_type_period ON ai_financial_metrics(metric_type, period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_decisions_type_created ON ai_decisions(decision_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_status_severity ON ai_alerts(status, severity, created_at DESC);

-- Insert default AI settings
INSERT INTO ai_settings (setting_category, setting_key, setting_value, description) VALUES
('performance', 'page_load_threshold_ms', '3000'::jsonb, 'Maximum acceptable page load time in milliseconds'),
('performance', 'db_query_threshold_ms', '500'::jsonb, 'Maximum acceptable database query time in milliseconds'),
('security', 'failed_login_threshold', '5'::jsonb, 'Number of failed logins before account lock'),
('security', 'suspicious_activity_window_minutes', '15'::jsonb, 'Time window for detecting suspicious activity patterns'),
('financial', 'payment_overdue_days_warning', '7'::jsonb, 'Days before sending first payment reminder'),
('financial', 'payment_overdue_days_critical', '14'::jsonb, 'Days before escalating payment follow-up'),
('notifications', 'staff_email_alerts', 'true'::jsonb, 'Enable email alerts to staff'),
('automation', 'auto_optimization_enabled', 'true'::jsonb, 'Enable automatic performance optimizations'),
('automation', 'auto_security_actions_enabled', 'true'::jsonb, 'Enable automatic security responses')
ON CONFLICT (setting_key) DO NOTHING;;