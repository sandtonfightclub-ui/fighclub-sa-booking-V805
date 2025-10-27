Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
        'Access-Control-Max-Age': '86400',
        'Access-Control-Allow-Credentials': 'false'
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        // Get environment variables
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        
        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase configuration missing');
        }

        console.log('Running invoice safety monitoring...');
        const today = new Date().toISOString().split('T')[0];
        const alerts = [];

        // 1. Check for failed invoice generations (missing invoices for active subscriptions)
        const activeSubscriptionsResponse = await fetch(
            `${supabaseUrl}/rest/v1/member_subscriptions?status=eq.active`,
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );

        if (activeSubscriptionsResponse.ok) {
            const activeSubscriptions = await activeSubscriptionsResponse.json();
            
            for (const subscription of activeSubscriptions) {
                // Check if subscription has the expected number of invoices
                const invoicesResponse = await fetch(
                    `${supabaseUrl}/rest/v1/invoices?subscription_id=eq.${subscription.id}`,
                    {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'apikey': serviceRoleKey
                        }
                    }
                );

                if (invoicesResponse.ok) {
                    const invoices = await invoicesResponse.json();
                    
                    if (invoices.length < subscription.total_billing_cycles) {
                        alerts.push({
                            type: 'MISSING_INVOICES',
                            severity: 'HIGH',
                            subscription_id: subscription.id,
                            member_id: subscription.member_id,
                            expected_invoices: subscription.total_billing_cycles,
                            actual_invoices: invoices.length,
                            message: `Subscription missing ${subscription.total_billing_cycles - invoices.length} invoices`
                        });
                    }
                }
            }
        }

        // 2. Check for overdue invoices that should have been activated
        const overdueInvoicesResponse = await fetch(
            `${supabaseUrl}/rest/v1/invoices?pre_generated=eq.true&due_date=lt.${today}&status=eq.pending`,
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );

        if (overdueInvoicesResponse.ok) {
            const overdueInvoices = await overdueInvoicesResponse.json();
            
            for (const invoice of overdueInvoices) {
                alerts.push({
                    type: 'OVERDUE_PRE_GENERATED_INVOICE',
                    severity: 'MEDIUM',
                    invoice_id: invoice.id,
                    invoice_number: invoice.invoice_number,
                    member_id: invoice.member_id,
                    due_date: invoice.due_date,
                    message: `Pre-generated invoice overdue and not activated`
                });
            }
        }

        // 3. Check for invoices due within 3 days that haven't been paid
        const threeDaysFromNow = new Date();
        threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
        const threeDaysDate = threeDaysFromNow.toISOString().split('T')[0];

        const upcomingDueInvoicesResponse = await fetch(
            `${supabaseUrl}/rest/v1/invoices?due_date=lte.${threeDaysDate}&due_date=gte.${today}&status=eq.pending&pre_generated=eq.false`,
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );

        if (upcomingDueInvoicesResponse.ok) {
            const upcomingInvoices = await upcomingDueInvoicesResponse.json();
            
            for (const invoice of upcomingInvoices) {
                alerts.push({
                    type: 'UPCOMING_DUE_INVOICE',
                    severity: 'LOW',
                    invoice_id: invoice.id,
                    invoice_number: invoice.invoice_number,
                    member_id: invoice.member_id,
                    due_date: invoice.due_date,
                    amount: invoice.amount,
                    message: `Invoice due within 3 days - payment reminder needed`
                });
            }
        }

        // 4. Check for database inconsistencies
        const orphanedInvoicesResponse = await fetch(
            `${supabaseUrl}/rest/v1/invoices?subscription_id=not.is.null`,
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );

        if (orphanedInvoicesResponse.ok) {
            const invoicesWithSubscriptions = await orphanedInvoicesResponse.json();
            
            for (const invoice of invoicesWithSubscriptions) {
                // Check if subscription still exists
                const subscriptionCheckResponse = await fetch(
                    `${supabaseUrl}/rest/v1/member_subscriptions?id=eq.${invoice.subscription_id}`,
                    {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'apikey': serviceRoleKey
                        }
                    }
                );

                if (subscriptionCheckResponse.ok) {
                    const subscriptions = await subscriptionCheckResponse.json();
                    
                    if (subscriptions.length === 0) {
                        alerts.push({
                            type: 'ORPHANED_INVOICE',
                            severity: 'MEDIUM',
                            invoice_id: invoice.id,
                            invoice_number: invoice.invoice_number,
                            subscription_id: invoice.subscription_id,
                            message: `Invoice references non-existent subscription`
                        });
                    }
                }
            }
        }

        // 5. Create error log entry if there are alerts
        if (alerts.length > 0) {
            const errorLogData = {
                timestamp: new Date().toISOString(),
                type: 'INVOICE_SAFETY_MONITORING',
                alert_count: alerts.length,
                high_severity_alerts: alerts.filter(a => a.severity === 'HIGH').length,
                medium_severity_alerts: alerts.filter(a => a.severity === 'MEDIUM').length,
                low_severity_alerts: alerts.filter(a => a.severity === 'LOW').length,
                alerts: alerts,
                status: 'NEEDS_ATTENTION'
            };

            console.log('Safety monitoring alerts found:', JSON.stringify(errorLogData, null, 2));
        } else {
            console.log('Safety monitoring: All systems operational');
        }

        // 6. Generate summary report
        const summary = {
            monitoring_date: today,
            total_alerts: alerts.length,
            alert_breakdown: {
                high_severity: alerts.filter(a => a.severity === 'HIGH').length,
                medium_severity: alerts.filter(a => a.severity === 'MEDIUM').length,
                low_severity: alerts.filter(a => a.severity === 'LOW').length
            },
            alert_types: {
                missing_invoices: alerts.filter(a => a.type === 'MISSING_INVOICES').length,
                overdue_pre_generated: alerts.filter(a => a.type === 'OVERDUE_PRE_GENERATED_INVOICE').length,
                upcoming_due: alerts.filter(a => a.type === 'UPCOMING_DUE_INVOICE').length,
                orphaned_invoices: alerts.filter(a => a.type === 'ORPHANED_INVOICE').length
            },
            system_status: alerts.length === 0 ? 'HEALTHY' : 
                          alerts.some(a => a.severity === 'HIGH') ? 'CRITICAL' : 'WARNING'
        };

        return new Response(JSON.stringify({
            data: {
                summary,
                alerts,
                recommendations: generateRecommendations(alerts)
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Invoice safety monitoring error:', error);

        const errorResponse = {
            error: {
                code: 'SAFETY_MONITORING_FAILED',
                message: error.message,
                timestamp: new Date().toISOString()
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

function generateRecommendations(alerts: any[]) {
    const recommendations = [];
    
    const highSeverityAlerts = alerts.filter(a => a.severity === 'HIGH');
    if (highSeverityAlerts.length > 0) {
        recommendations.push({
            priority: 'URGENT',
            action: 'Immediate investigation required for missing invoices',
            details: 'Some subscriptions are missing expected invoices. Check invoice pre-generation system.'
        });
    }
    
    const overduePreGenerated = alerts.filter(a => a.type === 'OVERDUE_PRE_GENERATED_INVOICE');
    if (overduePreGenerated.length > 0) {
        recommendations.push({
            priority: 'HIGH',
            action: 'Activate overdue pre-generated invoices',
            details: 'Run invoice scheduler manually to activate overdue invoices.'
        });
    }
    
    const upcomingDue = alerts.filter(a => a.type === 'UPCOMING_DUE_INVOICE');
    if (upcomingDue.length > 0) {
        recommendations.push({
            priority: 'NORMAL',
            action: 'Send payment reminders',
            details: `${upcomingDue.length} invoices are due within 3 days. Send payment reminders to members.`
        });
    }
    
    return recommendations;
}