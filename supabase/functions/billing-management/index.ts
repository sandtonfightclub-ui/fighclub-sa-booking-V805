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
        const url = new URL(req.url);
        const action = url.searchParams.get('action');
        
        // Get environment variables
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        
        if (!serviceRoleKey || !supabaseUrl) {
            throw new Error('Supabase configuration missing');
        }

        console.log('Billing management request:', action);

        switch (action) {
            case 'create_package_with_terms':
                return await createPackageWithTerms(req, supabaseUrl, serviceRoleKey, corsHeaders);
            
            case 'assign_package_to_member':
                return await assignPackageToMember(req, supabaseUrl, serviceRoleKey, corsHeaders);
            
            case 'cancel_member_package':
                return await cancelMemberPackage(req, supabaseUrl, serviceRoleKey, corsHeaders);
            
            case 'process_auto_renewals':
                return await processAutoRenewals(req, supabaseUrl, serviceRoleKey, corsHeaders);
            
            case 'get_member_billing_status':
                return await getMemberBillingStatus(req, supabaseUrl, serviceRoleKey, corsHeaders);
            
            default:
                throw new Error('Invalid action specified');
        }

    } catch (error) {
        console.error('Billing management error:', error);

        const errorResponse = {
            error: {
                code: 'BILLING_MANAGEMENT_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

async function createPackageWithTerms(req: Request, supabaseUrl: string, serviceRoleKey: string, corsHeaders: any) {
    const requestData = await req.json();
    const { packageData, terms } = requestData;
    
    console.log('Creating package with terms:', packageData, terms);
    
    // Create the main package
    const packageResponse = await fetch(`${supabaseUrl}/rest/v1/membership_packages`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'apikey': serviceRoleKey,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
        },
        body: JSON.stringify({
            ...packageData,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        })
    });

    if (!packageResponse.ok) {
        const errorText = await packageResponse.text();
        throw new Error(`Failed to create package: ${errorText}`);
    }

    const packageResult = await packageResponse.json();
    const packageId = packageResult[0].id;
    
    // Create package terms
    const termPromises = terms.map(async (term: any) => {
        return await fetch(`${supabaseUrl}/rest/v1/package_terms`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                package_id: packageId,
                term_months: term.months,
                term_price: term.price,
                is_active: true,
                created_at: new Date().toISOString()
            })
        });
    });
    
    await Promise.all(termPromises);
    
    return new Response(JSON.stringify({
        data: {
            package: packageResult[0],
            terms: terms,
            message: 'Package created successfully with terms'
        }
    }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
}

async function assignPackageToMember(req: Request, supabaseUrl: string, serviceRoleKey: string, corsHeaders: any) {
    const requestData = await req.json();
    const { memberId, packageId, termMonths } = requestData;
    
    console.log('Assigning package to member:', { memberId, packageId, termMonths });
    
    // Get package term details
    const termResponse = await fetch(`${supabaseUrl}/rest/v1/package_terms?package_id=eq.${packageId}&term_months=eq.${termMonths}&is_active=eq.true`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'apikey': serviceRoleKey
        }
    });
    
    if (!termResponse.ok) {
        throw new Error('Failed to fetch package term details');
    }
    
    const terms = await termResponse.json();
    if (terms.length === 0) {
        throw new Error('Package term not found');
    }
    
    const selectedTerm = terms[0];
    
    // Calculate dates
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + termMonths);
    
    // Create billing cycle
    const billingCycleResponse = await fetch(`${supabaseUrl}/rest/v1/billing_cycles`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'apikey': serviceRoleKey,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
        },
        body: JSON.stringify({
            member_id: memberId,
            package_id: packageId,
            initial_term_months: termMonths,
            initial_term_start_date: startDate.toISOString().split('T')[0],
            initial_term_end_date: endDate.toISOString().split('T')[0],
            current_billing_period_start: startDate.toISOString().split('T')[0],
            current_billing_period_end: endDate.toISOString().split('T')[0],
            status: 'active',
            is_in_initial_term: true,
            auto_renewal_enabled: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        })
    });
    
    if (!billingCycleResponse.ok) {
        const errorText = await billingCycleResponse.text();
        throw new Error(`Failed to create billing cycle: ${errorText}`);
    }
    
    const billingCycle = await billingCycleResponse.json();
    
    // Update member record
    const memberUpdateResponse = await fetch(`${supabaseUrl}/rest/v1/members?id=eq.${memberId}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'apikey': serviceRoleKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            membership_package_id: packageId,
            status: 'active',
            expiry_date: endDate.toISOString().split('T')[0],
            updated_at: new Date().toISOString()
        })
    });
    
    if (!memberUpdateResponse.ok) {
        throw new Error('Failed to update member record');
    }
    
    return new Response(JSON.stringify({
        data: {
            billing_cycle: billingCycle[0],
            term_price: selectedTerm.term_price,
            message: 'Package assigned successfully'
        }
    }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
}

async function cancelMemberPackage(req: Request, supabaseUrl: string, serviceRoleKey: string, corsHeaders: any) {
    const requestData = await req.json();
    const { billingCycleId, adminId } = requestData;
    
    console.log('Cancelling member package:', { billingCycleId, adminId });
    
    const cancelDate = new Date().toISOString().split('T')[0];
    
    // Update billing cycle
    const updateResponse = await fetch(`${supabaseUrl}/rest/v1/billing_cycles?id=eq.${billingCycleId}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'apikey': serviceRoleKey,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            status: 'cancelled',
            auto_renewal_enabled: false,
            cancellation_date: cancelDate,
            cancelled_by_admin_id: adminId,
            updated_at: new Date().toISOString()
        })
    });
    
    if (!updateResponse.ok) {
        throw new Error('Failed to cancel billing cycle');
    }
    
    return new Response(JSON.stringify({
        data: {
            message: 'Package cancelled successfully',
            cancellation_date: cancelDate
        }
    }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
}

async function processAutoRenewals(req: Request, supabaseUrl: string, serviceRoleKey: string, corsHeaders: any) {
    console.log('Processing auto-renewals...');
    
    const today = new Date().toISOString().split('T')[0];
    
    // Find billing cycles that need renewal
    const renewalResponse = await fetch(`${supabaseUrl}/rest/v1/billing_cycles?current_billing_period_end=lte.${today}&status=eq.active&auto_renewal_enabled=eq.true`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'apikey': serviceRoleKey
        }
    });
    
    if (!renewalResponse.ok) {
        throw new Error('Failed to fetch cycles for renewal');
    }
    
    const cyclesForRenewal = await renewalResponse.json();
    const renewedCycles = [];
    
    for (const cycle of cyclesForRenewal) {
        const newPeriodStart = new Date(cycle.current_billing_period_end);
        newPeriodStart.setDate(newPeriodStart.getDate() + 1);
        
        const newPeriodEnd = new Date(newPeriodStart);
        newPeriodEnd.setMonth(newPeriodEnd.getMonth() + 1); // Monthly renewal
        
        // Update billing cycle
        const updateResponse = await fetch(`${supabaseUrl}/rest/v1/billing_cycles?id=eq.${cycle.id}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                current_billing_period_start: newPeriodStart.toISOString().split('T')[0],
                current_billing_period_end: newPeriodEnd.toISOString().split('T')[0],
                is_in_initial_term: false,
                updated_at: new Date().toISOString()
            })
        });
        
        if (updateResponse.ok) {
            renewedCycles.push(cycle.id);
        }
    }
    
    return new Response(JSON.stringify({
        data: {
            message: `Processed ${renewedCycles.length} auto-renewals`,
            renewed_cycles: renewedCycles.length,
            processed_date: today
        }
    }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
}

async function getMemberBillingStatus(req: Request, supabaseUrl: string, serviceRoleKey: string, corsHeaders: any) {
    const url = new URL(req.url);
    const memberId = url.searchParams.get('member_id');
    
    if (!memberId) {
        throw new Error('Member ID is required');
    }
    
    console.log('Getting billing status for member:', memberId);
    
    // Get current billing cycle
    const cycleResponse = await fetch(`${supabaseUrl}/rest/v1/billing_cycles?member_id=eq.${memberId}&status=eq.active`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'apikey': serviceRoleKey
        }
    });
    
    if (!cycleResponse.ok) {
        throw new Error('Failed to fetch billing cycle');
    }
    
    const cycles = await cycleResponse.json();
    
    return new Response(JSON.stringify({
        data: {
            billing_cycles: cycles,
            member_id: memberId
        }
    }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
}