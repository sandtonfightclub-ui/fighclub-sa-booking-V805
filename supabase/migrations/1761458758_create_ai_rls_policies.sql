-- Migration: create_ai_rls_policies
-- Created at: 1761458758

-- Enable RLS on all AI tables
ALTER TABLE ai_monitoring_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_financial_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_alerts ENABLE ROW LEVEL SECURITY;

-- RLS Policies for ai_monitoring_logs
CREATE POLICY "Staff can view monitoring logs" ON ai_monitoring_logs
    FOR SELECT TO anon, service_role
    USING (true);

CREATE POLICY "System can insert monitoring logs" ON ai_monitoring_logs
    FOR INSERT TO anon, service_role
    WITH CHECK (true);

CREATE POLICY "Staff can update monitoring logs" ON ai_monitoring_logs
    FOR UPDATE TO anon, service_role
    USING (true);

-- RLS Policies for ai_financial_metrics
CREATE POLICY "Staff can view financial metrics" ON ai_financial_metrics
    FOR SELECT TO anon, service_role
    USING (true);

CREATE POLICY "System can insert financial metrics" ON ai_financial_metrics
    FOR INSERT TO anon, service_role
    WITH CHECK (true);

-- RLS Policies for ai_decisions
CREATE POLICY "Staff can view decisions" ON ai_decisions
    FOR SELECT TO anon, service_role
    USING (true);

CREATE POLICY "System can insert decisions" ON ai_decisions
    FOR INSERT TO anon, service_role
    WITH CHECK (true);

CREATE POLICY "Staff can update decisions" ON ai_decisions
    FOR UPDATE TO anon, service_role
    USING (true);

-- RLS Policies for ai_settings
CREATE POLICY "Staff can view settings" ON ai_settings
    FOR SELECT TO anon, service_role
    USING (true);

CREATE POLICY "Staff can update settings" ON ai_settings
    FOR UPDATE TO anon, service_role
    USING (true);

-- RLS Policies for ai_alerts
CREATE POLICY "Staff can view alerts" ON ai_alerts
    FOR SELECT TO anon, service_role
    USING (true);

CREATE POLICY "System can insert alerts" ON ai_alerts
    FOR INSERT TO anon, service_role
    WITH CHECK (true);

CREATE POLICY "Staff can update alerts" ON ai_alerts
    FOR UPDATE TO anon, service_role
    USING (true);;