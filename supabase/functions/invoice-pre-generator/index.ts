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

        const { member_id, package_id, subscription_start_date } = await req.json();

        if (!member_id || !package_id || !subscription_start_date) {
            throw new Error('member_id, package_id, and subscription_start_date are required');
        }

        console.log('Generating invoices for subscription:', { member_id, package_id, subscription_start_date });

        // Get package details
        const packageResponse = await fetch(`${supabaseUrl}/rest/v1/membership_packages?id=eq.${package_id}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey
            }
        });

        if (!packageResponse.ok) {
            throw new Error('Failed to fetch package details');
        }

        const packages = await packageResponse.json();
        if (packages.length === 0) {
            throw new Error('Package not found');
        }

        const packageData = packages[0];
        const { package_length_months, billing_frequency, price } = packageData;

        // Calculate billing cycles and intervals
        let billingIntervalMonths: number;
        let totalBillingCycles: number;
        let pricePerBilling: number;

        switch (billing_frequency) {
            case 'monthly':
                billingIntervalMonths = 1;
                totalBillingCycles = package_length_months;
                pricePerBilling = price;
                break;
            case '6_month_upfront':
                billingIntervalMonths = 6;
                totalBillingCycles = Math.ceil(package_length_months / 6);
                pricePerBilling = price * 6;
                break;
            case '12_month_upfront':
                billingIntervalMonths = 12;
                totalBillingCycles = Math.ceil(package_length_months / 12);
                pricePerBilling = price * 12;
                break;
            default:
                throw new Error('Invalid billing frequency');
        }

        // Calculate subscription end date
        const startDate = new Date(subscription_start_date);
        const endDate = new Date(startDate);
        endDate.setMonth(endDate.getMonth() + package_length_months);

        // Calculate next billing date
        const nextBillingDate = new Date(startDate);
        nextBillingDate.setMonth(nextBillingDate.getMonth() + billingIntervalMonths);

        // Create subscription record
        const subscriptionData = {
            member_id,
            package_id,
            subscription_start_date: startDate.toISOString().split('T')[0],
            subscription_end_date: endDate.toISOString().split('T')[0],
            billing_frequency,
            status: 'active',
            total_billing_cycles: totalBillingCycles,
            current_billing_cycle: 1,
            next_billing_date: nextBillingDate.toISOString().split('T')[0],
            auto_renewal: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        const subscriptionResponse = await fetch(`${supabaseUrl}/rest/v1/member_subscriptions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(subscriptionData)
        });

        if (!subscriptionResponse.ok) {
            const errorText = await subscriptionResponse.text();
            throw new Error(`Failed to create subscription: ${errorText}`);
        }

        const subscription = await subscriptionResponse.json();
        const subscriptionId = subscription[0].id;

        console.log('Subscription created:', subscriptionId);

        // Generate all invoices for the subscription
        const invoices = [];
        const currentDate = new Date(startDate);

        for (let cycle = 1; cycle <= totalBillingCycles; cycle++) {
            // Calculate due date for this cycle
            const dueDate = new Date(startDate);
            dueDate.setMonth(dueDate.getMonth() + (cycle - 1) * billingIntervalMonths);

            // First invoice is due immediately, others are pre-generated
            const isPreGenerated = cycle > 1;

            const invoiceNumber = `INV-${Date.now()}-${member_id.substring(0, 8)}-${cycle}`;

            const invoiceData = {
                member_id,
                package_id,
                subscription_id: subscriptionId,
                invoice_number: invoiceNumber,
                amount: pricePerBilling,
                currency: 'ZAR',
                status: 'pending',
                issue_date: new Date().toISOString().split('T')[0],
                due_date: dueDate.toISOString().split('T')[0],
                billing_cycle_number: cycle,
                pre_generated: isPreGenerated,
                generated_at: new Date().toISOString(),
                notes: `${billing_frequency} billing - Cycle ${cycle} of ${totalBillingCycles}`,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };

            invoices.push(invoiceData);
        }

        // Insert all invoices
        const invoicesResponse = await fetch(`${supabaseUrl}/rest/v1/invoices`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(invoices)
        });

        if (!invoicesResponse.ok) {
            const errorText = await invoicesResponse.text();
            throw new Error(`Failed to create invoices: ${errorText}`);
        }

        console.log(`Generated ${invoices.length} invoices for subscription ${subscriptionId}`);

        // Update member's subscription reference
        const memberUpdateResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${member_id}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                membership_package_id: package_id,
                expiry_date: endDate.toISOString().split('T')[0],
                updated_at: new Date().toISOString()
            })
        });

        if (!memberUpdateResponse.ok) {
            console.warn('Failed to update member expiry date');
        }

        return new Response(JSON.stringify({
            data: {
                subscription_id: subscriptionId,
                total_invoices_generated: invoices.length,
                total_billing_cycles: totalBillingCycles,
                billing_frequency,
                subscription_start_date: startDate.toISOString().split('T')[0],
                subscription_end_date: endDate.toISOString().split('T')[0],
                next_billing_date: nextBillingDate.toISOString().split('T')[0],
                price_per_billing: pricePerBilling,
                invoices: invoices.map(inv => ({
                    cycle: inv.billing_cycle_number,
                    due_date: inv.due_date,
                    amount: inv.amount,
                    pre_generated: inv.pre_generated
                }))
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Invoice pre-generation error:', error);

        const errorResponse = {
            error: {
                code: 'INVOICE_PRE_GENERATION_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});