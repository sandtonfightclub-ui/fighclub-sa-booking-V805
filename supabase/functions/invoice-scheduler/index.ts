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

        console.log('Running invoice scheduler to activate invoices due within 10 days...');

        // Calculate the date 10 days from now
        const tenDaysFromNow = new Date();
        tenDaysFromNow.setDate(tenDaysFromNow.getDate() + 10);
        const tenDaysDate = tenDaysFromNow.toISOString().split('T')[0];
        
        const today = new Date().toISOString().split('T')[0];

        // Find pre-generated invoices that should be activated (due within 10 days)
        const invoicesResponse = await fetch(
            `${supabaseUrl}/rest/v1/invoices?pre_generated=eq.true&due_date=lte.${tenDaysDate}&due_date=gte.${today}&status=eq.pending`,
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );

        if (!invoicesResponse.ok) {
            throw new Error('Failed to fetch pre-generated invoices');
        }

        const preGeneratedInvoices = await invoicesResponse.json();
        
        console.log(`Found ${preGeneratedInvoices.length} pre-generated invoices due within 10 days`);

        const activatedInvoices = [];

        for (const invoice of preGeneratedInvoices) {
            // "Activate" the invoice by setting pre_generated to false and updating issue_date
            const updateResponse = await fetch(`${supabaseUrl}/rest/v1/invoices?id=eq.${invoice.id}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    pre_generated: false,
                    issue_date: today,
                    notes: `${invoice.notes} - Activated on ${today}`,
                    updated_at: new Date().toISOString()
                })
            });

            if (updateResponse.ok) {
                activatedInvoices.push({
                    invoice_id: invoice.id,
                    invoice_number: invoice.invoice_number,
                    member_id: invoice.member_id,
                    due_date: invoice.due_date,
                    amount: invoice.amount,
                    billing_cycle: invoice.billing_cycle_number
                });
                
                console.log(`Activated invoice ${invoice.invoice_number} for member ${invoice.member_id}`);
            } else {
                console.error(`Failed to activate invoice ${invoice.id}`);
            }
        }

        // Also check for active subscriptions that need their billing cycle updated
        const subscriptionsResponse = await fetch(
            `${supabaseUrl}/rest/v1/member_subscriptions?status=eq.active&next_billing_date=lte.${today}`,
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey
                }
            }
        );

        if (subscriptionsResponse.ok) {
            const subscriptions = await subscriptionsResponse.json();
            console.log(`Found ${subscriptions.length} subscriptions ready for billing cycle update`);

            for (const subscription of subscriptions) {
                // Calculate next billing date
                let billingIntervalMonths = 1;
                switch (subscription.billing_frequency) {
                    case '6_month_upfront':
                        billingIntervalMonths = 6;
                        break;
                    case '12_month_upfront':
                        billingIntervalMonths = 12;
                        break;
                }

                const nextBilling = new Date(subscription.next_billing_date);
                nextBilling.setMonth(nextBilling.getMonth() + billingIntervalMonths);

                const newCycleNumber = subscription.current_billing_cycle + 1;
                const isCompleted = newCycleNumber > subscription.total_billing_cycles;

                // Update subscription
                const subscriptionUpdate = {
                    current_billing_cycle: isCompleted ? subscription.total_billing_cycles : newCycleNumber,
                    next_billing_date: isCompleted ? null : nextBilling.toISOString().split('T')[0],
                    status: isCompleted ? 'expired' : 'active',
                    updated_at: new Date().toISOString()
                };

                await fetch(`${supabaseUrl}/rest/v1/member_subscriptions?id=eq.${subscription.id}`, {
                    method: 'PATCH',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(subscriptionUpdate)
                });

                console.log(`Updated subscription ${subscription.id} to cycle ${newCycleNumber}`);
            }
        }

        return new Response(JSON.stringify({
            data: {
                message: `Processed ${activatedInvoices.length} invoice activations`,
                activated_invoices: activatedInvoices.length,
                processing_date: today,
                activation_window: '10 days',
                activated_invoices_details: activatedInvoices
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Invoice scheduler error:', error);

        const errorResponse = {
            error: {
                code: 'INVOICE_SCHEDULER_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});