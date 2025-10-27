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

        const requestData = await req.json();
        const { action, member_id, subscription_id, package_id } = requestData;

        console.log('Subscription manager action:', action, { member_id, subscription_id, package_id });

        switch (action) {
            case 'create_subscription': {
                if (!member_id || !package_id) {
                    throw new Error('member_id and package_id are required for creating subscription');
                }

                // Create subscription using invoice pre-generator
                const response = await fetch(`${supabaseUrl}/functions/v1/invoice-pre-generator`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        member_id,
                        package_id,
                        subscription_start_date: new Date().toISOString().split('T')[0]
                    })
                });

                if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(`Failed to create subscription: ${errorText}`);
                }

                const result = await response.json();
                return new Response(JSON.stringify(result), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

            case 'cancel_subscription': {
                if (!subscription_id) {
                    throw new Error('subscription_id is required for canceling subscription');
                }

                // Update subscription status
                const updateResponse = await fetch(`${supabaseUrl}/rest/v1/member_subscriptions?id=eq.${subscription_id}`, {
                    method: 'PATCH',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        status: 'cancelled',
                        auto_renewal: false,
                        updated_at: new Date().toISOString()
                    })
                });

                if (!updateResponse.ok) {
                    throw new Error('Failed to cancel subscription');
                }

                // Cancel all pending pre-generated invoices for this subscription
                const cancelInvoicesResponse = await fetch(
                    `${supabaseUrl}/rest/v1/invoices?subscription_id=eq.${subscription_id}&pre_generated=eq.true&status=eq.pending`,
                    {
                        method: 'PATCH',
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'apikey': serviceRoleKey,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            status: 'cancelled',
                            notes: 'Cancelled due to subscription cancellation',
                            updated_at: new Date().toISOString()
                        })
                    }
                );

                if (!cancelInvoicesResponse.ok) {
                    console.warn('Failed to cancel pre-generated invoices');
                }

                return new Response(JSON.stringify({
                    data: {
                        message: 'Subscription cancelled successfully',
                        subscription_id,
                        cancelled_at: new Date().toISOString()
                    }
                }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

            case 'get_subscription_details': {
                if (!subscription_id && !member_id) {
                    throw new Error('Either subscription_id or member_id is required');
                }

                let subscriptionQuery = `${supabaseUrl}/rest/v1/member_subscriptions?select=*`;
                if (subscription_id) {
                    subscriptionQuery += `&id=eq.${subscription_id}`;
                } else {
                    subscriptionQuery += `&member_id=eq.${member_id}&status=eq.active`;
                }

                const subscriptionResponse = await fetch(subscriptionQuery, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey
                    }
                });

                if (!subscriptionResponse.ok) {
                    throw new Error('Failed to fetch subscription details');
                }

                const subscriptions = await subscriptionResponse.json();
                if (subscriptions.length === 0) {
                    throw new Error('Subscription not found');
                }

                const subscription = subscriptions[0];

                // Get related invoices
                const invoicesResponse = await fetch(
                    `${supabaseUrl}/rest/v1/invoices?subscription_id=eq.${subscription.id}&order=billing_cycle_number`,
                    {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'apikey': serviceRoleKey
                        }
                    }
                );

                let invoices = [];
                if (invoicesResponse.ok) {
                    invoices = await invoicesResponse.json();
                }

                return new Response(JSON.stringify({
                    data: {
                        subscription,
                        invoices,
                        summary: {
                            total_invoices: invoices.length,
                            paid_invoices: invoices.filter(inv => inv.status === 'paid').length,
                            pending_invoices: invoices.filter(inv => inv.status === 'pending').length,
                            pre_generated_invoices: invoices.filter(inv => inv.pre_generated).length
                        }
                    }
                }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

            default:
                throw new Error(`Unknown action: ${action}`);
        }

    } catch (error) {
        console.error('Subscription manager error:', error);

        const errorResponse = {
            error: {
                code: 'SUBSCRIPTION_MANAGER_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});